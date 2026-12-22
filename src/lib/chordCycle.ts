import type {
  ChordCycleSettings,
  ChordCycleTemplate,
  ChordQuality,
  KeyDirection,
  KeyMovement,
} from '../types/metronome';

export const KEY_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

// Jazz-standard ii-V chord spellings for each major key (0 = C .. 11 = B)
const II_V_BY_KEY: readonly [string, string][] = [
  ['Dm7', 'G7'], // C
  ['Ebm7', 'Ab7'], // Db
  ['Em7', 'A7'], // D
  ['Fm7', 'Bb7'], // Eb
  ['F#m7', 'B7'], // E
  ['Gm7', 'C7'], // F
  ['Abm7', 'Db7'], // Gb
  ['Am7', 'D7'], // G
  ['Bbm7', 'Eb7'], // Ab
  ['Bm7', 'E7'], // A
  ['Cm7', 'F7'], // Bb
  ['C#m7', 'F#7'], // B
];

export type DeterministicKeyMovement = Exclude<KeyMovement, 'random'>;

export const DETERMINISTIC_MOVEMENT_ORDER: readonly DeterministicKeyMovement[] = [
  'half-step',
  'whole-step',
  'minor-3rd',
  'major-3rd',
  'fourths',
  'fifths',
];

const MOVEMENT_SEMITONES: Record<DeterministicKeyMovement, number> = {
  'half-step': 1,
  'whole-step': 2,
  'minor-3rd': 3,
  'major-3rd': 4,
  fourths: 5,
  fifths: 7,
};

export const CHORD_TEMPLATE_OPTIONS: { id: ChordCycleTemplate; label: string; example: string }[] =
  [
    { id: 'ii-V', label: '大調 ii–V', example: 'Dm7 → G7' },
    { id: 'single', label: '單一和弦', example: 'C / Cm7 / C7' },
  ];

export const CHORD_QUALITY_OPTIONS: { id: ChordQuality; label: string }[] = [
  { id: '', label: '純調名' },
  { id: 'm7', label: 'm7' },
  { id: '7', label: '7' },
  { id: 'maj7', label: 'maj7' },
  { id: 'm7b5', label: 'm7b5' },
];

export const KEY_MOVEMENT_OPTIONS: { id: KeyMovement; label: string; shortLabel: string }[] = [
  { id: 'half-step', label: '半音', shortLabel: '半音' },
  { id: 'whole-step', label: '全音', shortLabel: '全音' },
  { id: 'minor-3rd', label: '小三度', shortLabel: '小三度' },
  { id: 'major-3rd', label: '大三度', shortLabel: '大三度' },
  { id: 'fourths', label: '四度圈', shortLabel: '四度圈' },
  { id: 'fifths', label: '五度圈', shortLabel: '五度圈' },
  { id: 'random', label: '隨機', shortLabel: '隨機' },
];

export const KEY_DIRECTION_OPTIONS: { id: KeyDirection; label: string }[] = [
  { id: 'up', label: '上行' },
  { id: 'down', label: '下行' },
  { id: 'ping-pong', label: '折返' },
];

export const BARS_PER_CHORD_PRESETS: { value: number; label: string }[] = [
  { value: 0.5, label: '半小節' },
  { value: 1, label: '1 小節' },
  { value: 2, label: '2 小節' },
  { value: 4, label: '4 小節' },
];

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function normalizeKeyIndex(index: number): number {
  return ((Math.round(index) % 12) + 12) % 12;
}

export function getChordsForKey(
  keyIndex: number,
  template: ChordCycleTemplate,
  quality: ChordQuality,
): string[] {
  const k = normalizeKeyIndex(keyIndex);
  if (template === 'ii-V') {
    const [ii, v] = II_V_BY_KEY[k];
    return [ii, v];
  }
  return [`${KEY_NAMES[k]}${quality}`];
}

export function buildDeterministicKeySequence(
  startKeyIndex: number,
  movement: Exclude<KeyMovement, 'random'>,
  direction: KeyDirection,
): number[] {
  const start = normalizeKeyIndex(startKeyIndex);
  const step = MOVEMENT_SEMITONES[movement];
  const cycleLen = 12 / gcd(12, step);

  if (direction === 'down') {
    const keys: number[] = [];
    for (let i = 0; i < cycleLen; i++) {
      keys.push(normalizeKeyIndex(start - i * step));
    }
    return keys;
  }

  const ascending: number[] = [];
  for (let i = 0; i < cycleLen; i++) {
    ascending.push(normalizeKeyIndex(start + i * step));
  }

  if (direction === 'up' || ascending.length <= 2) {
    return ascending;
  }

  // Ping-pong: ascend through one full cycle, then descend back without duplicating endpoints
  const descending = ascending.slice(1, -1).reverse();
  return [...ascending, ...descending];
}

function shuffleKeys(keys: number[]): number[] {
  const arr = [...keys];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function getPreviewChords(settings: ChordCycleSettings): {
  currentChords: string[];
  nextChords: string[];
} {
  const startChords = getChordsForKey(settings.startKeyIndex, settings.template, settings.quality);

  if (settings.movement === 'random') {
    return {
      currentChords: startChords,
      nextChords: ['隨機'],
    };
  }

  const keySeq = buildDeterministicKeySequence(
    settings.startKeyIndex,
    settings.movement,
    settings.direction,
  );
  const currentKey = keySeq[0] ?? settings.startKeyIndex;
  const nextKey = keySeq[1] ?? currentKey;
  return {
    currentChords: getChordsForKey(currentKey, settings.template, settings.quality),
    nextChords: getChordsForKey(nextKey, settings.template, settings.quality),
  };
}

export function getNextDeterministicMovement(
  movement: DeterministicKeyMovement,
): DeterministicKeyMovement {
  const idx = DETERMINISTIC_MOVEMENT_ORDER.indexOf(movement);
  if (idx < 0) return DETERMINISTIC_MOVEMENT_ORDER[0];
  return DETERMINISTIC_MOVEMENT_ORDER[(idx + 1) % DETERMINISTIC_MOVEMENT_ORDER.length];
}

export function getMovementShortLabel(movement: KeyMovement): string {
  return KEY_MOVEMENT_OPTIONS.find((m) => m.id === movement)?.shortLabel ?? movement;
}

export function getDirectionShortLabel(direction: KeyDirection): string {
  return KEY_DIRECTION_OPTIONS.find((d) => d.id === direction)?.label ?? direction;
}

export function getTemplateShortLabel(template: ChordCycleTemplate, quality: ChordQuality): string {
  if (template === 'ii-V') return 'ii–V';
  return quality === '' ? '調名' : quality;
}

export function formatBarsPerChord(barsPerChord: number): string {
  if (barsPerChord === 0.5) return '半小節';
  return `${barsPerChord} 小節`;
}

export class ChordCycleRunner {
  private settings: ChordCycleSettings;
  private currentMovement: KeyMovement = 'half-step';
  private fixedKeyUnits: string[][] = [];
  private keyCursor = 0;
  private chordIndexInUnit = 0;

  // Random mode queue (each entry is a key unit, e.g. ['Dm7', 'G7'] or ['Cm7'])
  private randomQueue: string[][] = [];
  private randomBag: number[] = [];
  private lastRandomKey: number | null = null;

  constructor(settings: ChordCycleSettings) {
    this.settings = settings;
    this.reset(settings);
  }

  private isAutoAdvanceActive(): boolean {
    return this.settings.autoAdvanceMovement && this.settings.movement !== 'random';
  }

  private loadDeterministicMovement(movement: DeterministicKeyMovement): void {
    this.currentMovement = movement;
    this.keyCursor = 0;
    const keySeq = buildDeterministicKeySequence(
      this.settings.startKeyIndex,
      movement,
      this.settings.direction,
    );
    this.fixedKeyUnits = keySeq.map((k) =>
      getChordsForKey(k, this.settings.template, this.settings.quality),
    );
  }

  public reset(settings: ChordCycleSettings): void {
    this.settings = settings;
    this.currentMovement = settings.movement;
    this.keyCursor = 0;
    this.chordIndexInUnit = 0;
    this.fixedKeyUnits = [];
    this.randomQueue = [];
    this.randomBag = [];
    this.lastRandomKey = null;

    if (settings.movement === 'random') {
      const startKey = normalizeKeyIndex(settings.startKeyIndex);
      this.pushKeyToRandomQueue(startKey);
      this.lastRandomKey = startKey;
      const remaining = Array.from({ length: 12 }, (_, i) => i).filter((k) => k !== startKey);
      this.randomBag = shuffleKeys(remaining);
      this.ensureRandomBuffer();
    } else {
      this.loadDeterministicMovement(settings.movement);
    }
  }

  private pushKeyToRandomQueue(keyIndex: number): void {
    this.randomQueue.push(getChordsForKey(keyIndex, this.settings.template, this.settings.quality));
  }

  private ensureRandomBuffer(): void {
    while (this.randomQueue.length < 3) {
      if (this.randomBag.length === 0) {
        const nextBag = shuffleKeys(Array.from({ length: 12 }, (_, i) => i));
        if (this.lastRandomKey !== null && nextBag[0] === this.lastRandomKey) {
          const swapIdx = 1 + Math.floor(Math.random() * 11);
          const tmp = nextBag[0];
          nextBag[0] = nextBag[swapIdx];
          nextBag[swapIdx] = tmp;
        }
        this.randomBag = nextBag;
      }
      const nextKey = this.randomBag.shift();
      if (nextKey === undefined) break;
      this.lastRandomKey = nextKey;
      this.pushKeyToRandomQueue(nextKey);
    }
  }

  public getCurrentChords(): string[] {
    if (this.settings.movement === 'random') {
      this.ensureRandomBuffer();
      return this.randomQueue[0] ?? ['C'];
    }
    if (this.fixedKeyUnits.length === 0) return ['C'];
    return this.fixedKeyUnits[this.keyCursor % this.fixedKeyUnits.length];
  }

  public getActiveChordIndex(): number {
    const unitLen = this.getCurrentChords().length;
    return Math.min(this.chordIndexInUnit, Math.max(0, unitLen - 1));
  }

  public getNextChords(): string[] {
    if (this.settings.movement === 'random') {
      this.ensureRandomBuffer();
      return this.randomQueue[1] ?? this.randomQueue[0] ?? ['C'];
    }
    if (this.fixedKeyUnits.length === 0) return ['C'];
    return this.fixedKeyUnits[(this.keyCursor + 1) % this.fixedKeyUnits.length];
  }

  public getCurrentMovement(): KeyMovement {
    return this.currentMovement;
  }

  public getNextMovement(): KeyMovement | null {
    if (!this.isAutoAdvanceActive() || this.fixedKeyUnits.length === 0) return null;
    if (this.keyCursor + 1 >= this.fixedKeyUnits.length) {
      return getNextDeterministicMovement(this.currentMovement as DeterministicKeyMovement);
    }
    return null;
  }

  /** Advances to the next chord; returns true if this moved to a new key unit. */
  public advance(): boolean {
    const currentUnit = this.getCurrentChords();
    if (this.chordIndexInUnit + 1 < currentUnit.length) {
      this.chordIndexInUnit += 1;
      return false;
    }

    this.chordIndexInUnit = 0;
    if (this.settings.movement === 'random') {
      this.randomQueue.shift();
      this.ensureRandomBuffer();
      return true;
    }
    if (this.fixedKeyUnits.length === 0) return false;
    if (this.keyCursor + 1 < this.fixedKeyUnits.length) {
      this.keyCursor += 1;
    } else if (this.isAutoAdvanceActive()) {
      const nextMovement = getNextDeterministicMovement(
        this.currentMovement as DeterministicKeyMovement,
      );
      this.loadDeterministicMovement(nextMovement);
    } else {
      this.keyCursor = 0;
    }
    return true;
  }
}
