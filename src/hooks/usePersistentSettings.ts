import { useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  type MetronomeSettings,
  sanitizeMetronomeSettings,
} from '../types/metronome';

const STORAGE_KEY = 'metronome:settings:v1';

function loadSettings(): MetronomeSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MetronomeSettings>;
    return sanitizeMetronomeSettings(parsed);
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
