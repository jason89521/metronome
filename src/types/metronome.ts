export type BeatAccent = 'accent' | 'normal' | 'mute';

export type Subdivision = 1 | 2 | 3 | 4;

export type BeatUnit = 2 | 4 | 8;

export type SoundProfile = 'digital' | 'woodblock' | 'mechanical';

export interface MetronomeSettings {
  bpm: number;
  beatsPerBar: number;
  beatUnit: BeatUnit;
  accents: BeatAccent[];
  subdivision: Subdivision;
  volume: number; // 0 to 1
  muted: boolean;
  soundProfile: SoundProfile;
}

export type PresetSettings = Omit<MetronomeSettings, 'volume' | 'muted'>;

export interface MetronomePreset {
  id: string;
  name: string;
  settings: PresetSettings;
}

export const MIN_BPM = 20;
export const MAX_BPM = 300;

export const VALID_UNITS: BeatUnit[] = [2, 4, 8];
export const VALID_SUBS: Subdivision[] = [1, 2, 3, 4];
export const VALID_SOUNDS: SoundProfile[] = ['digital', 'woodblock', 'mechanical'];
export const VALID_ACCENTS: BeatAccent[] = ['accent', 'normal', 'mute'];

export const DEFAULT_SETTINGS: MetronomeSettings = {
  bpm: 80,
  beatsPerBar: 4,
  beatUnit: 4,
  accents: ['accent', 'normal', 'normal', 'normal'],
  subdivision: 1,
  volume: 0.8,
  muted: false,
  soundProfile: 'digital',
};

export function normalizeAccents(beatsPerBar: number, existing?: BeatAccent[]): BeatAccent[] {
  const result: BeatAccent[] = [];
  for (let i = 0; i < beatsPerBar; i++) {
    if (existing && i < existing.length) {
      result.push(existing[i]);
    } else {
      result.push(i === 0 ? 'accent' : 'normal');
    }
  }
  return result;
}

export function cycleAccent(current: BeatAccent): BeatAccent {
  if (current === 'accent') return 'normal';
  if (current === 'normal') return 'mute';
  return 'accent';
}

export function extractPresetSettings(settings: MetronomeSettings): PresetSettings {
  return {
    bpm: settings.bpm,
    beatsPerBar: settings.beatsPerBar,
    beatUnit: settings.beatUnit,
    accents: [...settings.accents],
    subdivision: settings.subdivision,
    soundProfile: settings.soundProfile,
  };
}

export function arePresetSettingsEqual(a: PresetSettings, b: PresetSettings): boolean {
  if (
    a.bpm !== b.bpm ||
    a.beatsPerBar !== b.beatsPerBar ||
    a.beatUnit !== b.beatUnit ||
    a.subdivision !== b.subdivision ||
    a.soundProfile !== b.soundProfile ||
    a.accents.length !== b.accents.length
  ) {
    return false;
  }
  for (let i = 0; i < a.accents.length; i++) {
    if (a.accents[i] !== b.accents[i]) return false;
  }
  return true;
}

export function sanitizePresetSettings(raw: Partial<PresetSettings> | null | undefined): PresetSettings {
  const bpm =
    typeof raw?.bpm === 'number' && Number.isFinite(raw.bpm)
      ? Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(raw.bpm)))
      : DEFAULT_SETTINGS.bpm;

  const beatsPerBar =
    typeof raw?.beatsPerBar === 'number' && Number.isInteger(raw.beatsPerBar)
      ? Math.min(12, Math.max(1, raw.beatsPerBar))
      : DEFAULT_SETTINGS.beatsPerBar;

  const beatUnit = VALID_UNITS.includes(raw?.beatUnit as BeatUnit)
    ? (raw?.beatUnit as BeatUnit)
    : DEFAULT_SETTINGS.beatUnit;

  const rawAccents = Array.isArray(raw?.accents)
    ? raw.accents.filter((a): a is BeatAccent => VALID_ACCENTS.includes(a as BeatAccent))
    : undefined;
  const accents = normalizeAccents(beatsPerBar, rawAccents);

  const subdivision = VALID_SUBS.includes(raw?.subdivision as Subdivision)
    ? (raw?.subdivision as Subdivision)
    : DEFAULT_SETTINGS.subdivision;

  const soundProfile = VALID_SOUNDS.includes(raw?.soundProfile as SoundProfile)
    ? (raw?.soundProfile as SoundProfile)
    : DEFAULT_SETTINGS.soundProfile;

  return {
    bpm,
    beatsPerBar,
    beatUnit,
    accents,
    subdivision,
    soundProfile,
  };
}

export const SOUND_OPTIONS: { id: SoundProfile; label: string; description: string }[] = [
  { id: 'digital', label: '電子聲 Digital', description: '清脆俐落的電子節拍聲' },
  { id: 'woodblock', label: '木魚聲 Woodblock', description: '溫潤不刺耳的木質敲擊聲' },
  { id: 'mechanical', label: '機械聲 Mechanical', description: '傳統鐘擺節拍器的咔噠聲' },
];

export const SUBDIVISION_OPTIONS: { value: Subdivision; label: string; shortLabel: string }[] = [
  { value: 1, label: '四分音符（每拍 1 響）', shortLabel: '1' },
  { value: 2, label: '八分音符（每拍 2 響）', shortLabel: '2' },
  { value: 3, label: '三連音（每拍 3 響）', shortLabel: '3' },
  { value: 4, label: '十六分音符（每拍 4 響）', shortLabel: '4' },
];
