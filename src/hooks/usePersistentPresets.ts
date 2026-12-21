import { useCallback, useEffect, useState } from 'react';
import {
  arePresetSettingsEqual,
  generatePresetId,
  type MetronomePreset,
  type PresetSettings,
  sanitizePresetSettings,
  sanitizePresetsList,
} from '../types/metronome';

const STORAGE_KEY = 'metronome:presets:v1';

interface StoredPresetsState {
  presets: MetronomePreset[];
  activePresetId: string | null;
  updatedAt: number;
}

function loadPresetsState(initialSettings?: PresetSettings): StoredPresetsState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { presets: [], activePresetId: null, updatedAt: 0 };

    const parsed = JSON.parse(raw) as Partial<StoredPresetsState>;
    const presets = sanitizePresetsList(parsed.presets);
    const seenIds = new Set(presets.map((p) => p.id));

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

    const updatedAt =
      typeof parsed.updatedAt === 'number' &&
      Number.isFinite(parsed.updatedAt) &&
      parsed.updatedAt >= 0
        ? parsed.updatedAt
        : 0;

    return { presets, activePresetId, updatedAt };
  } catch {
    return { presets: [], activePresetId: null, updatedAt: 0 };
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
        id: generatePresetId(),
        name,
        settings: sanitizePresetSettings(settings),
      };

      setState((prev) => ({
        presets: [newPreset, ...prev.presets],
        activePresetId: newPreset.id,
        updatedAt: Date.now(),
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
        updatedAt: Date.now(),
      };
    });
  }, []);

  const renamePreset = useCallback((id: string, rawName: string) => {
    const name = rawName.trim();
    if (!name) return;
    setState((prev) => {
      if (!prev.presets.some((p) => p.id === id)) return prev;
      return {
        ...prev,
        presets: prev.presets.map((p) => (p.id === id ? { ...p, name } : p)),
        updatedAt: Date.now(),
      };
    });
  }, []);

  const deletePreset = useCallback((id: string) => {
    setState((prev) => {
      if (!prev.presets.some((p) => p.id === id)) return prev;
      return {
        presets: prev.presets.filter((p) => p.id !== id),
        activePresetId: prev.activePresetId === id ? null : prev.activePresetId,
        updatedAt: Date.now(),
      };
    });
  }, []);

  const replacePresetsFromSync = useCallback(
    (nextPresets: MetronomePreset[], updatedAt: number) => {
      const sanitized = sanitizePresetsList(nextPresets);
      setState((prev) => {
        const stillHasActive =
          prev.activePresetId !== null && sanitized.some((p) => p.id === prev.activePresetId);
        return {
          presets: sanitized,
          activePresetId: stillHasActive ? prev.activePresetId : null,
          updatedAt,
        };
      });
    },
    [],
  );

  const activePreset = state.presets.find((p) => p.id === state.activePresetId) ?? null;

  return {
    presets: state.presets,
    activePresetId: state.activePresetId,
    activePreset,
    presetsUpdatedAt: state.updatedAt,
    setActivePresetId,
    createPreset,
    updatePresetSettings,
    renamePreset,
    deletePreset,
    replacePresetsFromSync,
  };
}
