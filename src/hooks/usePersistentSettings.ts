import { useEffect, useState } from 'react';
import {
  type BeatAccent,
  type BeatUnit,
  DEFAULT_SETTINGS,
  MAX_BPM,
  type MetronomeSettings,
  MIN_BPM,
  normalizeAccents,
  type SoundProfile,
  type Subdivision,
  sanitizeChordCycleSettings,
  sanitizeTimerSettings,
  sanitizeTrainerSettings,
} from '../types/metronome';

const STORAGE_KEY = 'metronome:settings:v1';

const VALID_UNITS: BeatUnit[] = [2, 4, 8];
const VALID_SUBS: Subdivision[] = [1, 2, 3, 4];
const VALID_SOUNDS: SoundProfile[] = ['digital', 'woodblock', 'mechanical'];
const VALID_ACCENTS: BeatAccent[] = ['accent', 'normal', 'mute'];

function loadSettings(): MetronomeSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MetronomeSettings>;

    const bpm =
      typeof parsed.bpm === 'number' && Number.isFinite(parsed.bpm)
        ? Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(parsed.bpm)))
        : DEFAULT_SETTINGS.bpm;

    const beatsPerBar =
      typeof parsed.beatsPerBar === 'number' && Number.isInteger(parsed.beatsPerBar)
        ? Math.min(12, Math.max(1, parsed.beatsPerBar))
        : DEFAULT_SETTINGS.beatsPerBar;

    const beatUnit = VALID_UNITS.includes(parsed.beatUnit as BeatUnit)
      ? (parsed.beatUnit as BeatUnit)
      : DEFAULT_SETTINGS.beatUnit;

    const rawAccents = Array.isArray(parsed.accents)
      ? parsed.accents.filter((a): a is BeatAccent => VALID_ACCENTS.includes(a as BeatAccent))
      : undefined;
    const accents = normalizeAccents(beatsPerBar, rawAccents);

    const subdivision = VALID_SUBS.includes(parsed.subdivision as Subdivision)
      ? (parsed.subdivision as Subdivision)
      : DEFAULT_SETTINGS.subdivision;

    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0, parsed.volume))
        : DEFAULT_SETTINGS.volume;

    const muted = typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted;

    const soundProfile = VALID_SOUNDS.includes(parsed.soundProfile as SoundProfile)
      ? (parsed.soundProfile as SoundProfile)
      : DEFAULT_SETTINGS.soundProfile;

    const trainer = sanitizeTrainerSettings(parsed.trainer);
    const timer = sanitizeTimerSettings(parsed.timer);
    const chordCycle = sanitizeChordCycleSettings(parsed.chordCycle);

    return {
      bpm,
      beatsPerBar,
      beatUnit,
      accents,
      subdivision,
      volume,
      muted,
      soundProfile,
      trainer,
      timer,
      chordCycle,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function usePersistentSettings() {
  const [settings, setSettings] = useState<MetronomeSettings>(loadSettings);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [settings]);

  return [settings, setSettings] as const;
}
