import type { BeatAccent, SoundProfile } from '../types/metronome';

export interface TriggerSoundParams {
  ctx: AudioContext;
  time: number;
  accent: BeatAccent;
  isSubdivision: boolean;
  profile: SoundProfile;
  volume: number;
  noiseBuffer: AudioBuffer | null;
}

export function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 0.05);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function triggerMetronomeSound({
  ctx,
  time,
  accent,
  isSubdivision,
  profile,
  volume,
  noiseBuffer,
}: TriggerSoundParams): void {
  const gainMultiplier = isSubdivision ? 0.42 : accent === 'accent' ? 1.0 : 0.7;
  const masterLevel = Math.max(0.0001, volume * gainMultiplier);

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
  if (noiseBuffer) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isSubdivision ? 1500 : accent === 'accent' ? 2800 : 2100, time);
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
  bodyOsc.frequency.setValueAtTime(isSubdivision ? 360 : accent === 'accent' ? 620 : 470, time);
  bodyOsc.frequency.exponentialRampToValueAtTime(180, time + 0.022);

  bodyGain.gain.setValueAtTime(0.0001, time);
  bodyGain.gain.linearRampToValueAtTime(masterLevel * 0.55, time + 0.001);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.028);

  bodyOsc.connect(bodyGain);
  bodyGain.connect(ctx.destination);
  bodyOsc.start(time);
  bodyOsc.stop(time + 0.032);
}
