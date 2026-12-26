export type BeatAccent = 'accent' | 'normal' | 'mute';

export type Subdivision = 1 | 2 | 3 | 4;

export type BeatUnit = 2 | 4 | 8;

export type TrainerMode = 'off' | 'tempo' | 'mute' | 'chord' | 'pomodoro';

export type TimerMode = 'off' | 'bars' | 'time';

export type TimeUnit = 'sec' | 'min';

export type ChordCycleTemplate = 'ii-V' | 'single';

export type ChordQuality = '' | 'm7' | '7' | 'maj7' | 'm7b5';

export type KeyMovement =
  'half-step' | 'whole-step' | 'minor-3rd' | 'major-3rd' | 'fourths' | 'fifths' | 'random';

export type KeyDirection = 'up' | 'down' | 'ping-pong';

export interface ChordTrainerConfig {
  template: ChordCycleTemplate;
  quality: ChordQuality;
  startKeyIndex: number; // 0..11
  movement: KeyMovement;
  direction: KeyDirection;
  autoAdvanceMovement: boolean; // true = advance through the 6 deterministic movement rules after each cycle
  barsPerChord: number; // 0.5 (half-bar) or integer 1..16
  countInBar: boolean; // true = 1-bar count-in before first key and every key change
}

export interface TimerSettings {
  mode: TimerMode;
  bars: number; // 1..999
  minutes: number; // 0..99
  seconds: number; // 0..59 (total >= 1s)
}

export interface TempoTrainerConfig {
  practiceDuration: number; // 1..999
  practiceUnit: TimeUnit;
  restDuration: number; // 0..999 (0 = no rest, seamless step up)
  restUnit: TimeUnit;
  bpmStep: number; // 1..50
  targetBpm: number; // MIN_BPM..MAX_BPM
  stopAtTarget: boolean; // true = run one final practice round at target BPM then stop; false = stay playing indefinitely
}

export interface MuteTrainerConfig {
  playBars: number; // 1..64
  muteBars: number; // 1..64
}

export interface PomodoroTrainerConfig {
  practiceDuration: number; // 1..999
  practiceUnit: TimeUnit;
  restDuration: number; // 0..999 (0 = seamless switch without rest/count-in)
  restUnit: TimeUnit;
  rounds: number; // 1..99
  infinite: boolean; // true = loop label list indefinitely
  labels: string[]; // 1..20 items, empty string allowed
}

export interface TrainerSettings {
  mode: TrainerMode;
  tempo: TempoTrainerConfig;
  mute: MuteTrainerConfig;
  chord: ChordTrainerConfig;
  pomodoro: PomodoroTrainerConfig;
}

export interface MetronomeSettings {
  bpm: number;
  beatsPerBar: number;
  beatUnit: BeatUnit;
  accents: BeatAccent[];
  subdivision: Subdivision;
  volume: number; // 0 to 1
  muted: boolean;
  trainer: TrainerSettings;
  timer: TimerSettings;
}

export type PresetSettings = Omit<MetronomeSettings, 'volume' | 'muted'>;

export interface MetronomePreset {
  id: string;
  name: string;
  settings: PresetSettings;
}

export const MIN_BPM = 20;
export const MAX_BPM = 300;
export const POMODORO_MIN_ITEMS = 1;
export const POMODORO_MAX_ITEMS = 20;
export const POMODORO_MAX_ROUNDS = 99;
export const POMODORO_LABEL_MAX_LENGTH = 40;

export const VALID_UNITS: BeatUnit[] = [2, 4, 8];
export const VALID_SUBS: Subdivision[] = [1, 2, 3, 4];
export const VALID_ACCENTS: BeatAccent[] = ['accent', 'normal', 'mute'];
export const VALID_TRAINER_MODES: TrainerMode[] = ['off', 'tempo', 'mute', 'chord', 'pomodoro'];
export const VALID_TIMER_MODES: TimerMode[] = ['off', 'bars', 'time'];
export const VALID_TIME_UNITS: TimeUnit[] = ['sec', 'min'];
export const VALID_CHORD_TEMPLATES: ChordCycleTemplate[] = ['ii-V', 'single'];
export const VALID_CHORD_QUALITIES: ChordQuality[] = ['', 'm7', '7', 'maj7', 'm7b5'];
export const VALID_KEY_MOVEMENTS: KeyMovement[] = [
  'half-step',
  'whole-step',
  'minor-3rd',
  'major-3rd',
  'fourths',
  'fifths',
  'random',
];
export const VALID_KEY_DIRECTIONS: KeyDirection[] = ['up', 'down', 'ping-pong'];

export const DEFAULT_CHORD_TRAINER_CONFIG: ChordTrainerConfig = {
  template: 'ii-V',
  quality: 'm7',
  startKeyIndex: 0, // C (Dm7 -> G7)
  movement: 'half-step',
  direction: 'ping-pong',
  autoAdvanceMovement: false,
  barsPerChord: 1,
  countInBar: true,
};

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  mode: 'off',
  bars: 16,
  minutes: 3,
  seconds: 0,
};

export const DEFAULT_POMODORO_TRAINER_CONFIG: PomodoroTrainerConfig = {
  practiceDuration: 2,
  practiceUnit: 'min',
  restDuration: 15,
  restUnit: 'sec',
  rounds: 1,
  infinite: false,
  labels: ['', ''],
};

export const DEFAULT_TRAINER_SETTINGS: TrainerSettings = {
  mode: 'off',
  tempo: {
    practiceDuration: 30,
    practiceUnit: 'sec',
    restDuration: 10,
    restUnit: 'sec',
    bpmStep: 5,
    targetBpm: MAX_BPM,
    stopAtTarget: true,
  },
  mute: {
    playBars: 3,
    muteBars: 1,
  },
  chord: DEFAULT_CHORD_TRAINER_CONFIG,
  pomodoro: DEFAULT_POMODORO_TRAINER_CONFIG,
};

export const DEFAULT_SETTINGS: MetronomeSettings = {
  bpm: 80,
  beatsPerBar: 4,
  beatUnit: 4,
  accents: ['accent', 'normal', 'normal', 'normal'],
  subdivision: 1,
  volume: 0.8,
  muted: false,
  trainer: DEFAULT_TRAINER_SETTINGS,
  timer: DEFAULT_TIMER_SETTINGS,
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

export function cloneChordTrainerConfig(chord: ChordTrainerConfig): ChordTrainerConfig {
  return {
    template: chord.template,
    quality: chord.quality,
    startKeyIndex: chord.startKeyIndex,
    movement: chord.movement,
    direction: chord.direction,
    autoAdvanceMovement: chord.autoAdvanceMovement,
    barsPerChord: chord.barsPerChord,
    countInBar: chord.countInBar,
  };
}

export function sanitizeChordTrainerConfig(
  raw: Partial<ChordTrainerConfig> | null | undefined,
): ChordTrainerConfig {
  const template = VALID_CHORD_TEMPLATES.includes(raw?.template as ChordCycleTemplate)
    ? (raw?.template as ChordCycleTemplate)
    : DEFAULT_CHORD_TRAINER_CONFIG.template;

  const quality = VALID_CHORD_QUALITIES.includes(raw?.quality as ChordQuality)
    ? (raw?.quality as ChordQuality)
    : DEFAULT_CHORD_TRAINER_CONFIG.quality;

  const startKeyIndex =
    typeof raw?.startKeyIndex === 'number' && Number.isFinite(raw.startKeyIndex)
      ? ((Math.round(raw.startKeyIndex) % 12) + 12) % 12
      : DEFAULT_CHORD_TRAINER_CONFIG.startKeyIndex;

  const movement = VALID_KEY_MOVEMENTS.includes(raw?.movement as KeyMovement)
    ? (raw?.movement as KeyMovement)
    : DEFAULT_CHORD_TRAINER_CONFIG.movement;

  const direction = VALID_KEY_DIRECTIONS.includes(raw?.direction as KeyDirection)
    ? (raw?.direction as KeyDirection)
    : DEFAULT_CHORD_TRAINER_CONFIG.direction;

  const autoAdvanceMovement =
    typeof raw?.autoAdvanceMovement === 'boolean'
      ? raw.autoAdvanceMovement
      : DEFAULT_CHORD_TRAINER_CONFIG.autoAdvanceMovement;

  let barsPerChord = DEFAULT_CHORD_TRAINER_CONFIG.barsPerChord;
  if (typeof raw?.barsPerChord === 'number' && Number.isFinite(raw.barsPerChord)) {
    if (raw.barsPerChord === 0.5) {
      barsPerChord = 0.5;
    } else {
      barsPerChord = Math.min(16, Math.max(1, Math.round(raw.barsPerChord)));
    }
  }

  const countInBar =
    typeof raw?.countInBar === 'boolean' ? raw.countInBar : DEFAULT_CHORD_TRAINER_CONFIG.countInBar;

  return {
    template,
    quality,
    startKeyIndex,
    movement,
    direction,
    autoAdvanceMovement,
    barsPerChord,
    countInBar,
  };
}

export function areChordTrainerConfigsEqual(a: ChordTrainerConfig, b: ChordTrainerConfig): boolean {
  return (
    a.template === b.template &&
    a.quality === b.quality &&
    a.startKeyIndex === b.startKeyIndex &&
    a.movement === b.movement &&
    a.direction === b.direction &&
    a.autoAdvanceMovement === b.autoAdvanceMovement &&
    a.barsPerChord === b.barsPerChord &&
    a.countInBar === b.countInBar
  );
}

export function getPomodoroSegmentLabel(labels: readonly string[], index: number): string {
  const raw = labels[index]?.trim();
  return raw ? raw : `第 ${index + 1} 段`;
}

export function clonePomodoroTrainerConfig(pomodoro: PomodoroTrainerConfig): PomodoroTrainerConfig {
  return {
    practiceDuration: pomodoro.practiceDuration,
    practiceUnit: pomodoro.practiceUnit,
    restDuration: pomodoro.restDuration,
    restUnit: pomodoro.restUnit,
    rounds: pomodoro.rounds,
    infinite: pomodoro.infinite,
    labels: [...pomodoro.labels],
  };
}

export function sanitizePomodoroTrainerConfig(
  raw: Partial<PomodoroTrainerConfig> | null | undefined,
): PomodoroTrainerConfig {
  const practiceDuration =
    typeof raw?.practiceDuration === 'number' && Number.isFinite(raw.practiceDuration)
      ? Math.min(999, Math.max(1, Math.round(raw.practiceDuration)))
      : DEFAULT_POMODORO_TRAINER_CONFIG.practiceDuration;

  const practiceUnit = VALID_TIME_UNITS.includes(raw?.practiceUnit as TimeUnit)
    ? (raw?.practiceUnit as TimeUnit)
    : DEFAULT_POMODORO_TRAINER_CONFIG.practiceUnit;

  const restDuration =
    typeof raw?.restDuration === 'number' && Number.isFinite(raw.restDuration)
      ? Math.min(999, Math.max(0, Math.round(raw.restDuration)))
      : DEFAULT_POMODORO_TRAINER_CONFIG.restDuration;

  const restUnit = VALID_TIME_UNITS.includes(raw?.restUnit as TimeUnit)
    ? (raw?.restUnit as TimeUnit)
    : DEFAULT_POMODORO_TRAINER_CONFIG.restUnit;

  const rounds =
    typeof raw?.rounds === 'number' && Number.isFinite(raw.rounds)
      ? Math.min(POMODORO_MAX_ROUNDS, Math.max(1, Math.round(raw.rounds)))
      : DEFAULT_POMODORO_TRAINER_CONFIG.rounds;

  const infinite =
    typeof raw?.infinite === 'boolean' ? raw.infinite : DEFAULT_POMODORO_TRAINER_CONFIG.infinite;

  let labels: string[];
  if (Array.isArray(raw?.labels)) {
    labels = raw.labels
      .filter((item): item is string => typeof item === 'string')
      .slice(0, POMODORO_MAX_ITEMS)
      .map((item) => item.slice(0, POMODORO_LABEL_MAX_LENGTH));
    if (labels.length < POMODORO_MIN_ITEMS) {
      labels = [''];
    }
  } else {
    labels = [...DEFAULT_POMODORO_TRAINER_CONFIG.labels];
  }

  return {
    practiceDuration,
    practiceUnit,
    restDuration,
    restUnit,
    rounds,
    infinite,
    labels,
  };
}

export function arePomodoroTrainerConfigsEqual(
  a: PomodoroTrainerConfig,
  b: PomodoroTrainerConfig,
): boolean {
  if (
    a.practiceDuration !== b.practiceDuration ||
    a.practiceUnit !== b.practiceUnit ||
    a.restDuration !== b.restDuration ||
    a.restUnit !== b.restUnit ||
    a.rounds !== b.rounds ||
    a.infinite !== b.infinite ||
    a.labels.length !== b.labels.length
  ) {
    return false;
  }
  for (let i = 0; i < a.labels.length; i++) {
    if (a.labels[i] !== b.labels[i]) return false;
  }
  return true;
}

export function cloneTrainerSettings(trainer: TrainerSettings): TrainerSettings {
  return {
    mode: trainer.mode,
    tempo: { ...trainer.tempo },
    mute: { ...trainer.mute },
    chord: cloneChordTrainerConfig(trainer.chord),
    pomodoro: clonePomodoroTrainerConfig(trainer.pomodoro),
  };
}

export function sanitizeTrainerSettings(
  raw: Partial<TrainerSettings> | null | undefined,
): TrainerSettings {
  const mode = VALID_TRAINER_MODES.includes(raw?.mode as TrainerMode)
    ? (raw?.mode as TrainerMode)
    : DEFAULT_TRAINER_SETTINGS.mode;

  const rawTempo = raw?.tempo;
  const practiceDuration =
    typeof rawTempo?.practiceDuration === 'number' && Number.isFinite(rawTempo.practiceDuration)
      ? Math.min(999, Math.max(1, Math.round(rawTempo.practiceDuration)))
      : DEFAULT_TRAINER_SETTINGS.tempo.practiceDuration;

  const practiceUnit = VALID_TIME_UNITS.includes(rawTempo?.practiceUnit as TimeUnit)
    ? (rawTempo?.practiceUnit as TimeUnit)
    : DEFAULT_TRAINER_SETTINGS.tempo.practiceUnit;

  const restDuration =
    typeof rawTempo?.restDuration === 'number' && Number.isFinite(rawTempo.restDuration)
      ? Math.min(999, Math.max(0, Math.round(rawTempo.restDuration)))
      : DEFAULT_TRAINER_SETTINGS.tempo.restDuration;

  const restUnit = VALID_TIME_UNITS.includes(rawTempo?.restUnit as TimeUnit)
    ? (rawTempo?.restUnit as TimeUnit)
    : DEFAULT_TRAINER_SETTINGS.tempo.restUnit;

  const bpmStep =
    typeof rawTempo?.bpmStep === 'number' && Number.isFinite(rawTempo.bpmStep)
      ? Math.min(50, Math.max(1, Math.round(rawTempo.bpmStep)))
      : DEFAULT_TRAINER_SETTINGS.tempo.bpmStep;

  const targetBpm =
    typeof rawTempo?.targetBpm === 'number' && Number.isFinite(rawTempo.targetBpm)
      ? Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(rawTempo.targetBpm)))
      : DEFAULT_TRAINER_SETTINGS.tempo.targetBpm;

  const stopAtTarget =
    typeof rawTempo?.stopAtTarget === 'boolean'
      ? rawTempo.stopAtTarget
      : DEFAULT_TRAINER_SETTINGS.tempo.stopAtTarget;

  const rawMute = raw?.mute;
  const playBars =
    typeof rawMute?.playBars === 'number' && Number.isFinite(rawMute.playBars)
      ? Math.min(64, Math.max(1, Math.round(rawMute.playBars)))
      : DEFAULT_TRAINER_SETTINGS.mute.playBars;

  const muteBars =
    typeof rawMute?.muteBars === 'number' && Number.isFinite(rawMute.muteBars)
      ? Math.min(64, Math.max(1, Math.round(rawMute.muteBars)))
      : DEFAULT_TRAINER_SETTINGS.mute.muteBars;

  const chord = sanitizeChordTrainerConfig(raw?.chord);
  const pomodoro = sanitizePomodoroTrainerConfig(raw?.pomodoro);

  return {
    mode,
    tempo: {
      practiceDuration,
      practiceUnit,
      restDuration,
      restUnit,
      bpmStep,
      targetBpm,
      stopAtTarget,
    },
    mute: {
      playBars,
      muteBars,
    },
    chord,
    pomodoro,
  };
}

export function areTrainerSettingsEqual(a: TrainerSettings, b: TrainerSettings): boolean {
  return (
    a.mode === b.mode &&
    a.tempo.practiceDuration === b.tempo.practiceDuration &&
    a.tempo.practiceUnit === b.tempo.practiceUnit &&
    a.tempo.restDuration === b.tempo.restDuration &&
    a.tempo.restUnit === b.tempo.restUnit &&
    a.tempo.bpmStep === b.tempo.bpmStep &&
    a.tempo.targetBpm === b.tempo.targetBpm &&
    a.tempo.stopAtTarget === b.tempo.stopAtTarget &&
    a.mute.playBars === b.mute.playBars &&
    a.mute.muteBars === b.mute.muteBars &&
    areChordTrainerConfigsEqual(a.chord, b.chord) &&
    arePomodoroTrainerConfigsEqual(a.pomodoro, b.pomodoro)
  );
}

export function cloneTimerSettings(timer: TimerSettings): TimerSettings {
  return {
    mode: timer.mode,
    bars: timer.bars,
    minutes: timer.minutes,
    seconds: timer.seconds,
  };
}

export function getTimerTotalSeconds(timer: Pick<TimerSettings, 'minutes' | 'seconds'>): number {
  return Math.max(1, timer.minutes * 60 + timer.seconds);
}

export function sanitizeTimerSettings(
  raw: Partial<TimerSettings> | null | undefined,
): TimerSettings {
  const mode = VALID_TIMER_MODES.includes(raw?.mode as TimerMode)
    ? (raw?.mode as TimerMode)
    : DEFAULT_TIMER_SETTINGS.mode;

  const bars =
    typeof raw?.bars === 'number' && Number.isFinite(raw.bars)
      ? Math.min(999, Math.max(1, Math.round(raw.bars)))
      : DEFAULT_TIMER_SETTINGS.bars;

  const minutes =
    typeof raw?.minutes === 'number' && Number.isFinite(raw.minutes)
      ? Math.min(99, Math.max(0, Math.round(raw.minutes)))
      : DEFAULT_TIMER_SETTINGS.minutes;

  let seconds =
    typeof raw?.seconds === 'number' && Number.isFinite(raw.seconds)
      ? Math.min(59, Math.max(0, Math.round(raw.seconds)))
      : DEFAULT_TIMER_SETTINGS.seconds;

  if (minutes === 0 && seconds === 0) {
    seconds = 1;
  }

  return {
    mode,
    bars,
    minutes,
    seconds,
  };
}

export function areTimerSettingsEqual(a: TimerSettings, b: TimerSettings): boolean {
  return (
    a.mode === b.mode && a.bars === b.bars && a.minutes === b.minutes && a.seconds === b.seconds
  );
}

export function clonePresetSettings(preset: PresetSettings): PresetSettings {
  return {
    bpm: preset.bpm,
    beatsPerBar: preset.beatsPerBar,
    beatUnit: preset.beatUnit,
    accents: [...preset.accents],
    subdivision: preset.subdivision,
    trainer: cloneTrainerSettings(preset.trainer),
    timer: cloneTimerSettings(preset.timer),
  };
}

export function extractPresetSettings(settings: MetronomeSettings): PresetSettings {
  return clonePresetSettings(settings);
}

export function applyPresetSettings(
  current: MetronomeSettings,
  preset: PresetSettings,
): MetronomeSettings {
  return {
    ...clonePresetSettings(preset),
    volume: current.volume,
    muted: current.muted,
  };
}

export function arePresetSettingsEqual(a: PresetSettings, b: PresetSettings): boolean {
  if (
    a.bpm !== b.bpm ||
    a.beatsPerBar !== b.beatsPerBar ||
    a.beatUnit !== b.beatUnit ||
    a.subdivision !== b.subdivision ||
    a.accents.length !== b.accents.length ||
    !areTrainerSettingsEqual(a.trainer, b.trainer) ||
    !areTimerSettingsEqual(a.timer, b.timer)
  ) {
    return false;
  }
  for (let i = 0; i < a.accents.length; i++) {
    if (a.accents[i] !== b.accents[i]) return false;
  }
  return true;
}

interface LegacyChordCycleSettings extends Partial<ChordTrainerConfig> {
  enabled?: boolean;
}

export function sanitizePresetSettings(
  raw: (Partial<PresetSettings> & { chordCycle?: LegacyChordCycleSettings }) | null | undefined,
): PresetSettings {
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

  const legacyChordCycle = raw?.chordCycle;
  const trainer = sanitizeTrainerSettings(raw?.trainer);
  // Migrate legacy v1 top-level chordCycle into trainer.chord.
  // If both a trainer mode (tempo/mute) and legacy chordCycle were enabled, preserve the trainer mode.
  if (legacyChordCycle && typeof legacyChordCycle === 'object') {
    if (!raw?.trainer?.chord) {
      trainer.chord = sanitizeChordTrainerConfig(legacyChordCycle);
    }
    if (trainer.mode === 'off' && legacyChordCycle.enabled === true) {
      trainer.mode = 'chord';
    }
  }

  const timer = sanitizeTimerSettings(raw?.timer);
  // Pomodoro trainer is mutually exclusive with Timer
  if (trainer.mode === 'pomodoro' && timer.mode !== 'off') {
    timer.mode = 'off';
  }

  return {
    bpm,
    beatsPerBar,
    beatUnit,
    accents,
    subdivision,
    trainer,
    timer,
  };
}

export function sanitizeMetronomeSettings(
  raw: Partial<MetronomeSettings> | null | undefined,
): MetronomeSettings {
  const presetSettings = sanitizePresetSettings(raw);

  const volume =
    typeof raw?.volume === 'number' && Number.isFinite(raw.volume)
      ? Math.min(1, Math.max(0, raw.volume))
      : DEFAULT_SETTINGS.volume;

  const muted = typeof raw?.muted === 'boolean' ? raw.muted : DEFAULT_SETTINGS.muted;

  return {
    ...presetSettings,
    volume,
    muted,
  };
}

export function generatePresetId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `preset-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function sanitizePresetsList(raw: unknown): MetronomePreset[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const presets: MetronomePreset[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<MetronomePreset>;
    const id =
      typeof candidate.id === 'string' && candidate.id.trim()
        ? candidate.id.trim()
        : generatePresetId();
    if (seenIds.has(id)) continue;
    const name = typeof candidate.name === 'string' ? candidate.name.trim() : '';
    if (!name) continue;

    seenIds.add(id);
    presets.push({
      id,
      name,
      settings: sanitizePresetSettings(candidate.settings),
    });
  }

  return presets;
}

export const SUBDIVISION_OPTIONS: { value: Subdivision; label: string; shortLabel: string }[] = [
  { value: 1, label: '四分音符（每拍 1 響）', shortLabel: '1' },
  { value: 2, label: '八分音符（每拍 2 響）', shortLabel: '2' },
  { value: 3, label: '三連音（每拍 3 響）', shortLabel: '3' },
  { value: 4, label: '十六分音符（每拍 4 響）', shortLabel: '4' },
];
