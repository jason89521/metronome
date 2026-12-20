import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type ChordCycleStatus,
  MetronomeEngine,
  type TimerStatus,
  type TrainerStatus,
} from './audio/MetronomeEngine';
import { BeatIndicators } from './components/BeatIndicators';
import { BottomBar } from './components/BottomBar';
import { ChordCycleSheet } from './components/ChordCycleSheet';
import { ControlPanel } from './components/ControlPanel';
import { PresetsBar } from './components/PresetsBar';
import { PresetsSheet } from './components/PresetsSheet';
import { BpmSheet, SettingsSheet, SubdivisionSheet, TimeSignatureSheet } from './components/Sheets';
import { TimerSheet } from './components/TimerSheet';
import { TopBar } from './components/TopBar';
import { TrainerSheet } from './components/TrainerSheet';
import { UpdateBanner } from './components/UpdateBanner';
import { usePersistentPresets } from './hooks/usePersistentPresets';
import { usePersistentSettings } from './hooks/usePersistentSettings';
import { usePwaUpdate } from './hooks/usePwaUpdate';
import { useWakeLock } from './hooks/useWakeLock';
import {
  arePresetSettingsEqual,
  type BeatUnit,
  type ChordCycleSettings,
  cloneChordCycleSettings,
  cloneTimerSettings,
  cloneTrainerSettings,
  cycleAccent,
  extractPresetSettings,
  MAX_BPM,
  type MetronomePreset,
  MIN_BPM,
  normalizeAccents,
  type SoundProfile,
  type Subdivision,
  type TimerSettings,
  type TrainerSettings,
} from './types/metronome';

type ActiveSheet =
  | 'none'
  | 'bpm'
  | 'timeSignature'
  | 'subdivision'
  | 'settings'
  | 'presets'
  | 'trainer'
  | 'timer'
  | 'chordCycle';

export default function App() {
  const [settings, setSettings] = usePersistentSettings();
  const {
    presets,
    activePresetId,
    activePreset,
    setActivePresetId,
    createPreset,
    updatePresetSettings,
    renamePreset,
    deletePreset,
  } = usePersistentPresets(extractPresetSettings(settings));
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeBeat, setActiveBeat] = useState<number | null>(null);
  const [trainerStatus, setTrainerStatus] = useState<TrainerStatus>({ phase: 'off' });
  const [timerStatus, setTimerStatus] = useState<TimerStatus>({ mode: 'off' });
  const [chordCycleStatus, setChordCycleStatus] = useState<ChordCycleStatus | null>(null);
  const [timerCompleted, setTimerCompleted] = useState(false);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>('none');
  const {
    appVersion,
    needRefresh,
    showUpdateBanner,
    checkStatus: updateCheckStatus,
    isUpdating,
    checkForUpdate,
    applyUpdate,
    dismissPrompt,
  } = usePwaUpdate();

  const isActivePresetModified = useMemo(() => {
    if (!activePreset) return false;
    return !arePresetSettingsEqual(extractPresetSettings(settings), activePreset.settings);
  }, [activePreset, settings]);

  const engineRef = useRef<MetronomeEngine | null>(null);
  const initialSettingsRef = useRef(settings);
  const tapTimesRef = useRef<number[]>([]);

  // Keep screen awake whenever metronome is playing
  useWakeLock(isPlaying);

  // Initialize Web Audio engine once
  useEffect(() => {
    const engine = new MetronomeEngine(initialSettingsRef.current, {
      onTick: (tick) => {
        setActiveBeat(tick.beatIndex);
      },
      onBpmChange: (nextBpm) => {
        const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(nextBpm)));
        setSettings((prev) => (prev.bpm === clamped ? prev : { ...prev, bpm: clamped }));
      },
      onTrainerStatus: (status) => {
        setTrainerStatus(status);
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
  }, [setSettings]);

  // Push setting updates live to the engine without interrupting playback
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
      engine.start();
      return true;
    });
  }, []);

  // Spacebar shortcut on desktop / external keyboards
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || activeSheet !== 'none') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'BUTTON' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      togglePlay();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSheet, togglePlay]);

  const setBpm = useCallback(
    (nextBpm: number) => {
      const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(nextBpm)));
      setSettings((prev) => (prev.bpm === clamped ? prev : { ...prev, bpm: clamped }));
    },
    [setSettings],
  );

  const adjustBpm = useCallback(
    (delta: number) => {
      setSettings((prev) => {
        const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, prev.bpm + delta));
        return prev.bpm === clamped ? prev : { ...prev, bpm: clamped };
      });
    },
    [setSettings],
  );

  const handleTapTempo = useCallback(() => {
    const now = performance.now();
    const history = tapTimesRef.current;

    if (history.length > 0 && now - history[history.length - 1] > 2000) {
      tapTimesRef.current = [now];
      return;
    }

    const updated = [...history, now].slice(-5); // keep up to 5 taps -> 4 intervals
    tapTimesRef.current = updated;

    if (updated.length >= 2) {
      let totalInterval = 0;
      for (let i = 1; i < updated.length; i++) {
        totalInterval += updated[i] - updated[i - 1];
      }
      const avgMs = totalInterval / (updated.length - 1);
      if (avgMs > 0) {
        const detectedBpm = Math.round(60000 / avgMs);
        setBpm(detectedBpm);
      }
    }
  }, [setBpm]);

  const handleCycleAccent = useCallback(
    (index: number) => {
      setSettings((prev) => {
        const nextAccents = [...prev.accents];
        nextAccents[index] = cycleAccent(nextAccents[index] ?? 'normal');
        return { ...prev, accents: nextAccents };
      });
    },
    [setSettings],
  );

  const handleVolumeChange = useCallback(
    (volume: number) => {
      setSettings((prev) => ({
        ...prev,
        volume,
        muted: volume > 0 ? false : prev.muted,
      }));
    },
    [setSettings],
  );

  const handleToggleMute = useCallback(() => {
    setSettings((prev) => ({ ...prev, muted: !prev.muted }));
  }, [setSettings]);

  const handleTimeSignatureChange = useCallback(
    (beatsPerBar: number, beatUnit: BeatUnit) => {
      setSettings((prev) => ({
        ...prev,
        beatsPerBar,
        beatUnit,
        accents: normalizeAccents(beatsPerBar, prev.accents),
      }));
    },
    [setSettings],
  );

  const handleSubdivisionChange = useCallback(
    (subdivision: Subdivision) => {
      setSettings((prev) => ({ ...prev, subdivision }));
    },
    [setSettings],
  );

  const handleSelectSound = useCallback(
    (soundProfile: SoundProfile) => {
      setSettings((prev) => ({ ...prev, soundProfile }));
      engineRef.current?.previewSound(soundProfile);
    },
    [setSettings],
  );

  const handleTrainerChange = useCallback(
    (trainer: TrainerSettings) => {
      setSettings((prev) => ({ ...prev, trainer }));
    },
    [setSettings],
  );

  const handleTimerChange = useCallback(
    (timer: TimerSettings) => {
      setTimerCompleted(false);
      setSettings((prev) => ({ ...prev, timer }));
    },
    [setSettings],
  );

  const handleChordCycleChange = useCallback(
    (chordCycle: ChordCycleSettings) => {
      setSettings((prev) => ({ ...prev, chordCycle }));
    },
    [setSettings],
  );

  const handleSelectPreset = useCallback(
    (preset: MetronomePreset) => {
      setTimerCompleted(false);
      setSettings((prev) => ({
        ...prev,
        bpm: preset.settings.bpm,
        beatsPerBar: preset.settings.beatsPerBar,
        beatUnit: preset.settings.beatUnit,
        accents: [...preset.settings.accents],
        subdivision: preset.settings.subdivision,
        soundProfile: preset.settings.soundProfile,
        trainer: cloneTrainerSettings(preset.settings.trainer),
        timer: cloneTimerSettings(preset.settings.timer),
        chordCycle: cloneChordCycleSettings(preset.settings.chordCycle),
      }));
      setActivePresetId(preset.id);
    },
    [setActivePresetId, setSettings],
  );

  const handleCreatePreset = useCallback(
    (name: string) => {
      createPreset(name, extractPresetSettings(settings));
    },
    [createPreset, settings],
  );

  const handleOverwritePreset = useCallback(
    (id: string) => {
      updatePresetSettings(id, extractPresetSettings(settings));
    },
    [settings, updatePresetSettings],
  );

  const handleApplyUpdate = useCallback(() => {
    void applyUpdate(() => {
      engineRef.current?.stop();
      setIsPlaying(false);
      setActiveBeat(null);
    });
  }, [applyUpdate]);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#1b1b1b]">
      <TopBar
        volume={settings.volume}
        muted={settings.muted}
        hasUpdate={needRefresh}
        onVolumeChange={handleVolumeChange}
        onToggleMute={handleToggleMute}
        onOpenSettings={() => setActiveSheet('settings')}
      />

      <UpdateBanner
        open={showUpdateBanner}
        suppressed={activeSheet !== 'none'}
        isUpdating={isUpdating}
        onApplyUpdate={handleApplyUpdate}
        onDismiss={dismissPrompt}
      />

      <BeatIndicators
        accents={settings.accents}
        activeBeat={activeBeat}
        isPlaying={isPlaying}
        trainerStatus={trainerStatus}
        timerStatus={timerStatus}
        timerCompleted={timerCompleted}
        chordCycle={settings.chordCycle}
        chordCycleStatus={chordCycleStatus}
        onCycleAccent={handleCycleAccent}
        onOpenChordCycle={() => setActiveSheet('chordCycle')}
      />

      <PresetsBar
        activePreset={activePreset}
        presetCount={presets.length}
        trainer={settings.trainer}
        trainerStatus={trainerStatus}
        timer={settings.timer}
        timerStatus={timerStatus}
        chordCycle={settings.chordCycle}
        isPlaying={isPlaying}
        onOpenPresets={() => setActiveSheet('presets')}
        onOpenTrainer={() => setActiveSheet('trainer')}
        onOpenTimer={() => setActiveSheet('timer')}
        onOpenChordCycle={() => setActiveSheet('chordCycle')}
      />

      <ControlPanel
        bpm={settings.bpm}
        isPlaying={isPlaying}
        onAdjustBpm={adjustBpm}
        onOpenBpmSheet={() => setActiveSheet('bpm')}
        onTapTempo={handleTapTempo}
        onTogglePlay={togglePlay}
      />

      <BottomBar
        beatsPerBar={settings.beatsPerBar}
        beatUnit={settings.beatUnit}
        subdivision={settings.subdivision}
        onOpenTimeSignature={() => setActiveSheet('timeSignature')}
        onOpenSubdivision={() => setActiveSheet('subdivision')}
      />

      <PresetsSheet
        open={activeSheet === 'presets'}
        presets={presets}
        activePresetId={activePresetId}
        isModified={isActivePresetModified}
        onSelectPreset={handleSelectPreset}
        onCreatePreset={handleCreatePreset}
        onOverwritePreset={handleOverwritePreset}
        onRenamePreset={renamePreset}
        onDeletePreset={deletePreset}
        onClose={() => setActiveSheet('none')}
      />

      <TrainerSheet
        open={activeSheet === 'trainer'}
        trainer={settings.trainer}
        onChangeTrainer={handleTrainerChange}
        onClose={() => setActiveSheet('none')}
      />

      <TimerSheet
        open={activeSheet === 'timer'}
        timer={settings.timer}
        onChangeTimer={handleTimerChange}
        onClose={() => setActiveSheet('none')}
      />

      <ChordCycleSheet
        open={activeSheet === 'chordCycle'}
        chordCycle={settings.chordCycle}
        onChangeChordCycle={handleChordCycleChange}
        onClose={() => setActiveSheet('none')}
      />

      <BpmSheet
        open={activeSheet === 'bpm'}
        bpm={settings.bpm}
        onChangeBpm={setBpm}
        onClose={() => setActiveSheet('none')}
      />

      <TimeSignatureSheet
        open={activeSheet === 'timeSignature'}
        beatsPerBar={settings.beatsPerBar}
        beatUnit={settings.beatUnit}
        onChangeTimeSignature={handleTimeSignatureChange}
        onClose={() => setActiveSheet('none')}
      />

      <SubdivisionSheet
        open={activeSheet === 'subdivision'}
        subdivision={settings.subdivision}
        onChangeSubdivision={handleSubdivisionChange}
        onClose={() => setActiveSheet('none')}
      />

      <SettingsSheet
        open={activeSheet === 'settings'}
        soundProfile={settings.soundProfile}
        appVersion={appVersion}
        needRefresh={needRefresh}
        updateCheckStatus={updateCheckStatus}
        isUpdating={isUpdating}
        onSelectSound={handleSelectSound}
        onCheckUpdate={() => {
          void checkForUpdate();
        }}
        onApplyUpdate={handleApplyUpdate}
        onClose={() => setActiveSheet('none')}
      />
    </div>
  );
}
