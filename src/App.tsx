import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BeatIndicators } from './components/BeatIndicators';
import { BottomBar } from './components/BottomBar';
import { ControlPanel } from './components/ControlPanel';
import { PresetsBar } from './components/PresetsBar';
import { PresetsSheet } from './components/PresetsSheet';
import { BpmSheet, SettingsSheet, SubdivisionSheet, TimeSignatureSheet } from './components/Sheets';
import { TimerSheet } from './components/TimerSheet';
import { TopBar } from './components/TopBar';
import { TrainerSheet } from './components/TrainerSheet';
import { UpdateBanner } from './components/UpdateBanner';
import { useGistSync } from './hooks/useGistSync';
import { useMetronomeEngine } from './hooks/useMetronomeEngine';
import { usePersistentPresets } from './hooks/usePersistentPresets';
import { usePersistentSettings } from './hooks/usePersistentSettings';
import { usePwaUpdate } from './hooks/usePwaUpdate';
import {
  applyPresetSettings,
  arePresetSettingsEqual,
  type BeatUnit,
  cycleAccent,
  DEFAULT_SETTINGS,
  extractPresetSettings,
  MAX_BPM,
  type MetronomePreset,
  MIN_BPM,
  normalizeAccents,
  type Subdivision,
  type TimerSettings,
  type TrainerSettings,
} from './types/metronome';

type ActiveSheet =
  'none' | 'bpm' | 'timeSignature' | 'subdivision' | 'settings' | 'presets' | 'trainer' | 'timer';

export default function App() {
  const [settings, setSettings] = usePersistentSettings();
  const {
    presets,
    activePresetId,
    activePreset,
    presetsUpdatedAt,
    setActivePresetId,
    createPreset,
    updatePresetSettings,
    renamePreset,
    deletePreset,
    replacePresetsFromSync,
  } = usePersistentPresets(extractPresetSettings(settings));
  const gistSync = useGistSync({
    presets,
    presetsUpdatedAt,
    replacePresetsFromSync,
  });
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>('none');
  // Tracks the latest BPM written by Auto Tempo while BPM has not been manually modified
  const [autoTempoState, setAutoTempoState] = useState<{
    presetId: string;
    bpm: number;
  } | null>(null);
  const activePresetRef = useRef(activePreset);
  activePresetRef.current = activePreset;
  const currentBpmRef = useRef(settings.bpm);
  currentBpmRef.current = settings.bpm;
  const autoTempoStateRef = useRef(autoTempoState);
  autoTempoStateRef.current = autoTempoState;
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

  const setBpm = useCallback(
    (nextBpm: number) => {
      const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(nextBpm)));
      autoTempoStateRef.current = null;
      setAutoTempoState(null);
      setSettings((prev) => (prev.bpm === clamped ? prev : { ...prev, bpm: clamped }));
    },
    [setSettings],
  );

  const handleAutoBpmChange = useCallback(
    (nextBpm: number) => {
      const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(nextBpm)));
      const preset = activePresetRef.current;
      if (preset) {
        const prevBpm = currentBpmRef.current;
        const prevAuto = autoTempoStateRef.current;
        const isAutoTracked =
          prevBpm === preset.settings.bpm ||
          (prevAuto !== null && prevAuto.presetId === preset.id && prevAuto.bpm === prevBpm);
        if (isAutoTracked) {
          const nextAuto = { presetId: preset.id, bpm: clamped };
          autoTempoStateRef.current = nextAuto;
          setAutoTempoState(nextAuto);
        }
      }
      currentBpmRef.current = clamped;
      setSettings((prev) => (prev.bpm === clamped ? prev : { ...prev, bpm: clamped }));
    },
    [setSettings],
  );

  const {
    isPlaying,
    activeBeat,
    trainerStatus,
    timerStatus,
    chordCycleStatus,
    timerCompleted,
    trainerCompleted,
    togglePlay,
    stop,
    clearTimerCompleted,
    clearTrainerCompleted,
  } = useMetronomeEngine(settings, handleAutoBpmChange);

  const isActivePresetModified = useMemo(() => {
    if (!activePreset) return false;
    return !arePresetSettingsEqual(extractPresetSettings(settings), activePreset.settings);
  }, [activePreset, settings]);

  const isActivePresetManuallyModified = useMemo(() => {
    if (!activePreset) return false;
    const current = extractPresetSettings(settings);
    if (
      autoTempoState &&
      autoTempoState.presetId === activePreset.id &&
      current.bpm === autoTempoState.bpm
    ) {
      return !arePresetSettingsEqual(
        { ...current, bpm: activePreset.settings.bpm },
        activePreset.settings,
      );
    }
    return !arePresetSettingsEqual(current, activePreset.settings);
  }, [activePreset, autoTempoState, settings]);

  const isAtDefaultSettings = useMemo(() => {
    return (
      activePresetId === null &&
      arePresetSettingsEqual(extractPresetSettings(settings), DEFAULT_SETTINGS)
    );
  }, [activePresetId, settings]);

  const tapTimesRef = useRef<number[]>([]);

  // Spacebar shortcut on desktop / external keyboards
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || activeSheet !== 'none') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      if (e.repeat) return;
      togglePlay();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSheet, togglePlay]);

  const adjustBpm = useCallback(
    (delta: number) => {
      autoTempoStateRef.current = null;
      setAutoTempoState(null);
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

  const handleTrainerChange = useCallback(
    (trainer: TrainerSettings) => {
      clearTrainerCompleted();
      if (trainer.mode === 'pomodoro') {
        clearTimerCompleted();
      }
      setSettings((prev) => ({
        ...prev,
        trainer,
        timer:
          trainer.mode === 'pomodoro' && prev.timer.mode !== 'off'
            ? { ...prev.timer, mode: 'off' }
            : prev.timer,
      }));
    },
    [clearTimerCompleted, clearTrainerCompleted, setSettings],
  );

  const handleTimerChange = useCallback(
    (timer: TimerSettings) => {
      clearTimerCompleted();
      const shouldClosePomodoro = timer.mode !== 'off' && settings.trainer.mode === 'pomodoro';
      if (shouldClosePomodoro) {
        clearTrainerCompleted();
      }
      setSettings((prev) => ({
        ...prev,
        timer,
        trainer:
          timer.mode !== 'off' && prev.trainer.mode === 'pomodoro'
            ? { ...prev.trainer, mode: 'off' }
            : prev.trainer,
      }));
    },
    [clearTimerCompleted, clearTrainerCompleted, setSettings, settings.trainer.mode],
  );

  const handleSelectPreset = useCallback(
    (preset: MetronomePreset) => {
      clearTimerCompleted();
      clearTrainerCompleted();
      autoTempoStateRef.current = null;
      setAutoTempoState(null);
      setSettings((prev) => applyPresetSettings(prev, preset.settings));
      setActivePresetId(preset.id);
    },
    [clearTimerCompleted, clearTrainerCompleted, setActivePresetId, setSettings],
  );

  const handleCreatePreset = useCallback(
    (name: string) => {
      autoTempoStateRef.current = null;
      setAutoTempoState(null);
      createPreset(name, extractPresetSettings(settings));
    },
    [createPreset, settings],
  );

  const handleOverwritePreset = useCallback(
    (id: string) => {
      autoTempoStateRef.current = null;
      setAutoTempoState(null);
      updatePresetSettings(id, extractPresetSettings(settings));
    },
    [settings, updatePresetSettings],
  );

  const handleResetSettings = useCallback(() => {
    clearTimerCompleted();
    clearTrainerCompleted();
    autoTempoStateRef.current = null;
    setAutoTempoState(null);
    setSettings((prev) => applyPresetSettings(prev, DEFAULT_SETTINGS));
    setActivePresetId(null);
  }, [clearTimerCompleted, clearTrainerCompleted, setActivePresetId, setSettings]);

  const handleApplyUpdate = useCallback(() => {
    void applyUpdate(stop);
  }, [applyUpdate, stop]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-background">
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
        trainer={settings.trainer}
        trainerStatus={trainerStatus}
        timerStatus={timerStatus}
        timerCompleted={timerCompleted}
        trainerCompleted={trainerCompleted}
        chordCycleStatus={chordCycleStatus}
        onCycleAccent={handleCycleAccent}
        onOpenTrainer={() => setActiveSheet('trainer')}
      />

      <PresetsBar
        activePreset={activePreset}
        isPresetModified={isActivePresetManuallyModified}
        presetCount={presets.length}
        trainer={settings.trainer}
        trainerStatus={trainerStatus}
        timer={settings.timer}
        timerStatus={timerStatus}
        chordCycleStatus={chordCycleStatus}
        isPlaying={isPlaying}
        onOpenPresets={() => setActiveSheet('presets')}
        onOpenTrainer={() => setActiveSheet('trainer')}
        onOpenTimer={() => setActiveSheet('timer')}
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
        isAtDefault={isAtDefaultSettings}
        onSelectPreset={handleSelectPreset}
        onCreatePreset={handleCreatePreset}
        onOverwritePreset={handleOverwritePreset}
        onRenamePreset={renamePreset}
        onDeletePreset={deletePreset}
        onResetSettings={handleResetSettings}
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
        isPomodoroActive={settings.trainer.mode === 'pomodoro'}
        onChangeTimer={handleTimerChange}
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
        appVersion={appVersion}
        needRefresh={needRefresh}
        updateCheckStatus={updateCheckStatus}
        isUpdating={isUpdating}
        gistSync={{
          isConnected: gistSync.isConnected,
          gistUrl: gistSync.gistUrl,
          status: gistSync.status,
          errorMessage: gistSync.errorMessage,
          lastSyncedAt: gistSync.lastSyncedAt,
          onConnect: gistSync.connect,
          onSyncNow: () => {
            void gistSync.syncNow();
          },
          onDisconnect: gistSync.disconnect,
        }}
        onCheckUpdate={() => {
          void checkForUpdate();
        }}
        onApplyUpdate={handleApplyUpdate}
        onClose={() => setActiveSheet('none')}
      />
    </div>
  );
}
