import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type ChordCycleStatus,
  MetronomeEngine,
  type TimerStatus,
  type TrainerStatus,
} from '../audio/MetronomeEngine';
import type { MetronomeSettings, SoundProfile } from '../types/metronome';
import { useWakeLock } from './useWakeLock';

export function useMetronomeEngine(
  settings: MetronomeSettings,
  onBpmChange: (nextBpm: number) => void,
) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeBeat, setActiveBeat] = useState<number | null>(null);
  const [trainerStatus, setTrainerStatus] = useState<TrainerStatus>({ phase: 'off' });
  const [timerStatus, setTimerStatus] = useState<TimerStatus>({ mode: 'off' });
  const [chordCycleStatus, setChordCycleStatus] = useState<ChordCycleStatus | null>(null);
  const [timerCompleted, setTimerCompleted] = useState(false);
  const [trainerCompleted, setTrainerCompleted] = useState(false);

  const engineRef = useRef<MetronomeEngine | null>(null);
  const initialSettingsRef = useRef(settings);
  const onBpmChangeRef = useRef(onBpmChange);
  onBpmChangeRef.current = onBpmChange;

  useWakeLock(isPlaying);

  useEffect(() => {
    const engine = new MetronomeEngine(initialSettingsRef.current, {
      onTick: (tick) => {
        setActiveBeat(tick.beatIndex);
      },
      onBpmChange: (nextBpm) => {
        onBpmChangeRef.current(nextBpm);
      },
      onTrainerStatus: (status) => {
        setTrainerStatus(status);
      },
      onTrainerComplete: () => {
        setIsPlaying(false);
        setActiveBeat(null);
        setTrainerCompleted(true);
      },
      onTimerStatus: (status) => {
        setTimerStatus(status);
      },
      onTimerComplete: () => {
        setIsPlaying(false);
        setActiveBeat(null);
        setTimerCompleted(true);
      },
      onChordCycleStatus: (status) => {
        setChordCycleStatus(status);
      },
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.updateConfig(settings);
  }, [settings]);

  const togglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setIsPlaying((prev) => {
      if (prev) {
        engine.stop();
        setActiveBeat(null);
        return false;
      }
      setTimerCompleted(false);
      setTrainerCompleted(false);
      engine.start();
      return true;
    });
  }, []);

  const stop = useCallback(() => {
    engineRef.current?.stop();
    setIsPlaying(false);
    setActiveBeat(null);
  }, []);

  const previewSound = useCallback((profile: SoundProfile) => {
    engineRef.current?.previewSound(profile);
  }, []);

  const clearTimerCompleted = useCallback(() => {
    setTimerCompleted(false);
  }, []);

  const clearTrainerCompleted = useCallback(() => {
    setTrainerCompleted(false);
  }, []);

  return {
    isPlaying,
    activeBeat,
    trainerStatus,
    timerStatus,
    chordCycleStatus,
    timerCompleted,
    trainerCompleted,
    togglePlay,
    stop,
    previewSound,
    clearTimerCompleted,
    clearTrainerCompleted,
  };
}
