import type { BeatAccent, SoundProfile, Subdivision } from '../types/metronome';

export interface EngineConfig {
  bpm: number;
  beatsPerBar: number;
  accents: BeatAccent[];
  subdivision: Subdivision;
  volume: number;
  muted: boolean;
  soundProfile: SoundProfile;
}

export interface BeatTickEvent {
  beatIndex: number; // 0-based main beat index
  subBeatIndex: number; // 0-based subdivision index within the beat
}

interface ScheduledVisualTick extends BeatTickEvent {
  time: number;
}

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.1;

export class MetronomeEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private isPlaying = false;
  private config: EngineConfig;
  private onTick: (event: BeatTickEvent) => void;

  private currentBeat = 0;
  private currentSubBeat = 0;
  private nextNoteTime = 0;
  private timerId: number | null = null;
  private rafId: number | null = null;
  private visualQueue: ScheduledVisualTick[] = [];

  constructor(config: EngineConfig, onTick: (event: BeatTickEvent) => void) {
    this.config = { ...config, accents: [...config.accents] };
    this.onTick = onTick;
  }

  public updateConfig(next: EngineConfig): void {
    const prevBeats = this.config.beatsPerBar;
    const prevSub = this.config.subdivision;
    this.config = { ...next, accents: [...next.accents] };

    if (this.currentBeat >= next.beatsPerBar || prevBeats !== next.beatsPerBar) {
      this.currentBeat = this.currentBeat % next.beatsPerBar;
    }
    if (this.currentSubBeat >= next.subdivision || prevSub !== next.subdivision) {
      this.currentSubBeat = 0;
    }
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.05);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public start(): void {
    if (this.isPlaying) return;
    const ctx = this.ensureContext();
    this.isPlaying = true;
    this.currentBeat = 0;
    this.currentSubBeat = 0;
    this.visualQueue = [];
    this.nextNoteTime = ctx.currentTime + 0.04;

    this.scheduler();
    this.timerId = window.setInterval(() => this.scheduler(), LOOKAHEAD_MS);
    this.rafId = window.requestAnimationFrame(() => this.drawLoop());
  }

  public stop(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.visualQueue = [];
  }

  public previewSound(profile: SoundProfile): void {
    const ctx = this.ensureContext();
    const t = ctx.currentTime + 0.01;
    this.triggerSound(ctx, t, 'accent', false, profile);
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private scheduler(): void {
    if (!this.ctx || !this.isPlaying) return;
    while (this.nextNoteTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      this.scheduleNote(this.currentBeat, this.currentSubBeat, this.nextNoteTime);
      this.advanceNote();
    }
  }

  private advanceNote(): void {
    const secondsPerBeat = 60.0 / this.config.bpm;
    const secondsPerSub = secondsPerBeat / this.config.subdivision;
    this.nextNoteTime += secondsPerSub;

    this.currentSubBeat += 1;
    if (this.currentSubBeat >= this.config.subdivision) {
      this.currentSubBeat = 0;
      this.currentBeat = (this.currentBeat + 1) % this.config.beatsPerBar;
    }
  }

  private scheduleNote(beatIndex: number, subBeatIndex: number, time: number): void {
    if (!this.ctx) return;

    this.visualQueue.push({ beatIndex, subBeatIndex, time });

    const accent: BeatAccent = this.config.accents[beatIndex] ?? 'normal';
    if (accent === 'mute') return;
    if (this.config.muted || this.config.volume <= 0.001) return;

    const isSubdivision = subBeatIndex > 0;
    this.triggerSound(this.ctx, time, accent, isSubdivision, this.config.soundProfile);
  }

  private triggerSound(
    ctx: AudioContext,
    time: number,
    accent: BeatAccent,
    isSubdivision: boolean,
    profile: SoundProfile,
  ): void {
    const gainMultiplier = isSubdivision ? 0.42 : accent === 'accent' ? 1.0 : 0.7;
    const masterLevel = Math.max(0.0001, this.config.volume * gainMultiplier);

    if (profile === 'digital') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = accent === 'accent' && !isSubdivision ? 'triangle' : 'sine';

      const freq = isSubdivision ? 740 : accent === 'accent' ? 1480 : 980;
      osc.frequency.setValueAtTime(freq, time);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.82, time + 0.038);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(masterLevel * 0.9, time + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.05);
      return;
    }

    if (profile === 'woodblock') {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      const baseFreq = isSubdivision ? 560 : accent === 'accent' ? 1040 : 760;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * 1.15, time);
      osc.frequency.exponentialRampToValueAtTime(baseFreq, time + 0.018);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(baseFreq * 2.4, time);
      osc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, time + 0.015);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(baseFreq * 1.3, time);
      filter.Q.setValueAtTime(3.2, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(masterLevel * 1.05, time + 0.0015);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time);
      osc2.start(time);
      osc.stop(time + 0.07);
      osc2.stop(time + 0.07);
      return;
    }

    // Mechanical metronome click: crisp filtered noise burst + woody body ping
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(
        isSubdivision ? 1500 : accent === 'accent' ? 2800 : 2100,
        time,
      );
      filter.Q.setValueAtTime(2.5, time);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, time);
      noiseGain.gain.linearRampToValueAtTime(masterLevel * 1.15, time + 0.001);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.022);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(time);
      noise.stop(time + 0.028);
    }

    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(
      isSubdivision ? 360 : accent === 'accent' ? 620 : 470,
      time,
    );
    bodyOsc.frequency.exponentialRampToValueAtTime(180, time + 0.022);

    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.linearRampToValueAtTime(masterLevel * 0.55, time + 0.001);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.028);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(time);
    bodyOsc.stop(time + 0.032);
  }

  private drawLoop(): void {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime;
    let latest: ScheduledVisualTick | null = null;

    while (this.visualQueue.length > 0 && this.visualQueue[0].time <= now) {
      latest = this.visualQueue.shift() ?? null;
    }

    if (latest) {
      this.onTick({
        beatIndex: latest.beatIndex,
        subBeatIndex: latest.subBeatIndex,
      });
    }

    this.rafId = window.requestAnimationFrame(() => this.drawLoop());
  }
}
