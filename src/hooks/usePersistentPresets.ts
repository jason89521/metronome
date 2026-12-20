import { useCallback, useEffect, useState } from 'react';
import {
  arePresetSettingsEqual,
  type MetronomePreset,
  type PresetSettings,
  sanitizePresetSettings,
} from '../types/metronome';

const STORAGE_KEY = 'metronome:presets:v1';

interface StoredPresetsState {
  presets: MetronomePreset[];
  activePresetId: string | null;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `preset-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadPresetsState(initialSettings?: PresetSettings): StoredPresetsState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { presets: [], activePresetId: null };

    const parsed = JSON.parse(raw) as Partial<StoredPresetsState>;
    const seenIds = new Set<string>();
    const presets: MetronomePreset[] = [];

    if (Array.isArray(parsed.presets)) {
      for (const item of parsed.presets) {
        if (!item || typeof item !== 'object') continue;
        const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : generateId();
        if (seenIds.has(id)) continue;
        const name = typeof item.name === 'string' ? item.name.trim() : '';
        if (!name) continue;

        seenIds.add(id);
        presets.push({
          id,
          name,
          settings: sanitizePresetSettings(item.settings),
        });
      }
    }

    let activePresetId =
      typeof parsed.activePresetId === 'string' && seenIds.has(parsed.activePresetId)
        ? parsed.activePresetId
        : null;

    // On app reopen, clear activePresetId if saved settings drifted from the preset
    if (activePresetId && initialSettings) {
      const matched = presets.find((p) => p.id === activePresetId);
      if (!matched || !arePresetSettingsEqual(initialSettings, matched.settings)) {
        activePresetId = null;
      }
    }

    return { presets, activePresetId };
  } catch {
    return { presets: [], activePresetId: null };
  }
}

export function usePersistentPresets(initialSettings?: PresetSettings) {
  const [state, setState] = useState<StoredPresetsState>(() => loadPresetsState(initialSettings));

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [state]);

  const setActivePresetId = useCallback((id: string | null) => {
    setState((prev) => {
      if (prev.activePresetId === id) return prev;
      if (id !== null && !prev.presets.some((p) => p.id === id)) return prev;
      return { ...prev, activePresetId: id };
    });
  }, []);

  const createPreset = useCallback(
    (rawName: string, settings: PresetSettings): MetronomePreset | null => {
      const name = rawName.trim();
      if (!name) return null;

      const newPreset: MetronomePreset = {
        id: generateId(),
        name,
        settings: sanitizePresetSettings(settings),
      };

      setState((prev) => ({
        presets: [newPreset, ...prev.presets],
        activePresetId: newPreset.id,
      }));

      return newPreset;
    },
    [],
  );

  const updatePresetSettings = useCallback((id: string, settings: PresetSettings) => {
    const sanitized = sanitizePresetSettings(settings);
    setState((prev) => {
      if (!prev.presets.some((p) => p.id === id)) return prev;
      return {
        presets: prev.presets.map((p) => (p.id === id ? { ...p, settings: sanitized } : p)),
        activePresetId: id,
      };
    });
  }, []);

  const renamePreset = useCallback((id: string, rawName: string) => {
    const name = rawName.trim();
    if (!name) return;
    setState((prev) => ({
      ...prev,
      presets: prev.presets.map((p) => (p.id === id ? { ...p, name } : p)),
    }));
  }, []);

  const deletePreset = useCallback((id: string) => {
    setState((prev) => ({
      presets: prev.presets.filter((p) => p.id !== id),
      activePresetId: prev.activePresetId === id ? null : prev.activePresetId,
    }));
  }, []);

  const activePreset = state.presets.find((p) => p.id === state.activePresetId) ?? null;

  return {
    presets: state.presets,
    activePresetId: state.activePresetId,
    activePreset,
    setActivePresetId,
    createPreset,
    updatePresetSettings,
    renamePreset,
    deletePreset,
  };
}
