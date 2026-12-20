import type { BeatAccent } from '../types/metronome';

export interface TriggerSoundParams {
  ctx: AudioContext;
  time: number;
  accent: BeatAccent;
  isSubdivision: boolean;
  volume: number;
}

export function triggerMetronomeSound({
  ctx,
  time,
  accent,
  isSubdivision,
  volume,
}: TriggerSoundParams): void {
  const gainMultiplier = isSubdivision ? 0.42 : accent === 'accent' ? 1.0 : 0.7;
  const masterLevel = Math.max(0.0001, volume * gainMultiplier);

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
}
