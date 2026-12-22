import { ChevronRight } from 'lucide-react';
import type { ChordCycleStatus, TimerStatus, TrainerStatus } from '../audio/MetronomeEngine';
import { getMovementShortLabel, getTemplateShortLabel } from '../lib/chordCycle';
import type {
  ChordCycleSettings,
  MetronomePreset,
  TimerSettings,
  TrainerSettings,
} from '../types/metronome';

interface PresetsBarProps {
  activePreset: MetronomePreset | null;
  isPresetModified: boolean;
  presetCount: number;
  trainer: TrainerSettings;
  trainerStatus: TrainerStatus;
  timer: TimerSettings;
  timerStatus: TimerStatus;
  chordCycle: ChordCycleSettings;
  chordCycleStatus: ChordCycleStatus | null;
  isPlaying: boolean;
  onOpenPresets: () => void;
  onOpenTrainer: () => void;
  onOpenTimer: () => void;
  onOpenChordCycle: () => void;
}

function formatCountdown(seconds?: number): string {
  const sec = Math.max(0, seconds ?? 0);
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function getTrainerSummary(
  trainer: TrainerSettings,
  status: TrainerStatus,
  isPlaying: boolean,
): { text: string; highlight: boolean } {
  if (trainer.mode === 'off') {
    return { text: '關閉', highlight: false };
  }

  if (isPlaying) {
    switch (status.phase) {
      case 'tempo-practice':
        return {
          text: `加速 · ${formatCountdown(status.remainingSeconds)}`,
          highlight: true,
        };
      case 'tempo-final':
        return {
          text: `達標 · ${formatCountdown(status.remainingSeconds)}`,
          highlight: true,
        };
      case 'tempo-rest':
        return {
          text: `休息 · ${formatCountdown(status.remainingSeconds)}`,
          highlight: true,
        };
      case 'tempo-countin':
        return {
          text: `預備拍 · ${status.nextBpm ?? ''}`,
          highlight: true,
        };
      case 'tempo-done':
        return {
          text: `達標 · ${status.targetBpm ?? trainer.tempo.targetBpm}`,
          highlight: true,
        };
      case 'mute-play':
        return {
          text: `發聲 ${status.currentBar ?? 1}/${status.totalBars ?? trainer.mute.playBars}`,
          highlight: true,
        };
      case 'mute-silent':
        return {
          text: `靜音 ${status.currentBar ?? 1}/${status.totalBars ?? trainer.mute.muteBars}`,
          highlight: true,
        };
      default:
        break;
    }
  }

  if (trainer.mode === 'tempo') {
    const unitLabel = trainer.tempo.practiceUnit === 'min' ? '分' : '秒';
    return {
      text: `+${trainer.tempo.bpmStep} · ${trainer.tempo.practiceDuration}${unitLabel}`,
      highlight: true,
    };
  }

  return {
    text: `播 ${trainer.mute.playBars} · 靜 ${trainer.mute.muteBars}`,
    highlight: true,
  };
}

function getTimerSummary(
  timer: TimerSettings,
  status: TimerStatus,
  isPlaying: boolean,
): { text: string; highlight: boolean } {
  if (timer.mode === 'off') {
    return { text: '關閉', highlight: false };
  }

  if (isPlaying) {
    if (status.mode === 'bars') {
      return {
        text: `${status.currentBar ?? 1}/${status.totalBars ?? timer.bars} 小節`,
        highlight: true,
      };
    }
    if (status.mode === 'time') {
      return {
        text: formatCountdown(status.remainingSeconds),
        highlight: true,
      };
    }
  }

  if (timer.mode === 'bars') {
    return { text: `${timer.bars} 小節`, highlight: true };
  }

  if (timer.minutes === 0) {
    return { text: `${timer.seconds}s`, highlight: true };
  }
  return {
    text: `${timer.minutes}:${String(timer.seconds).padStart(2, '0')}`,
    highlight: true,
  };
}

function getChordCycleSummary(
  chordCycle: ChordCycleSettings,
  status: ChordCycleStatus | null,
  isPlaying: boolean,
): {
  text: string;
  highlight: boolean;
} {
  if (!chordCycle.enabled) {
    return { text: '關閉', highlight: false };
  }
  const tpl = getTemplateShortLabel(chordCycle.template, chordCycle.quality);
  if (isPlaying && status?.enabled) {
    const mov = getMovementShortLabel(status.currentMovement);
    return {
      text: `${tpl} · ${mov}`,
      highlight: true,
    };
  }
  const mov = getMovementShortLabel(chordCycle.movement);
  const suffix = chordCycle.autoAdvanceMovement && chordCycle.movement !== 'random' ? '→' : '';
  return {
    text: `${tpl} · ${mov}${suffix}`,
    highlight: true,
  };
}

export function PresetsBar({
  activePreset,
  isPresetModified,
  presetCount,
  trainer,
  trainerStatus,
  timer,
  timerStatus,
  chordCycle,
  chordCycleStatus,
  isPlaying,
  onOpenPresets,
  onOpenTrainer,
  onOpenTimer,
  onOpenChordCycle,
}: PresetsBarProps) {
  const isPresetHighlighted = activePreset !== null && isPresetModified;
  const presetAriaLabel = activePreset
    ? isPresetHighlighted
      ? `預設清單，目前使用：${activePreset.name}（已修改），點擊開啟管理`
      : `預設清單，目前使用：${activePreset.name}，點擊開啟管理`
    : `預設清單，尚未選擇預設（共 ${presetCount} 筆），點擊開啟管理`;

  const trainerSummary = getTrainerSummary(trainer, trainerStatus, isPlaying);
  const isTrainerActive = trainer.mode !== 'off';
  const timerSummary = getTimerSummary(timer, timerStatus, isPlaying);
  const isTimerActive = timer.mode !== 'off';
  const chordSummary = getChordCycleSummary(chordCycle, chordCycleStatus, isPlaying);
  const isChordActive = chordCycle.enabled;

  return (
    <section className="bg-secondary px-2 pt-2 pb-0">
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
        {/* 1: Presets */}
        <button
          type="button"
          onClick={onOpenPresets}
          aria-label={presetAriaLabel}
          className={`group relative flex min-w-0 flex-col items-center justify-center rounded-xl border px-4 py-2 transition active:scale-[0.99] sm:px-6 sm:py-2.5 ${
            isPresetHighlighted
              ? 'border-primary/55 bg-primary/[0.07] hover:border-primary/80 hover:bg-primary/[0.11]'
              : 'border-border bg-secondary hover:border-border-strong hover:bg-surface-elevated'
          }`}
        >
          <span
            className={`max-w-full truncate text-[10px] font-medium ${
              isPresetHighlighted
                ? 'tracking-[0.12em] text-primary'
                : 'tracking-[0.18em] text-muted-foreground uppercase'
            }`}
          >
            {isPresetHighlighted ? 'PRESETS · 已修改' : 'PRESETS'}
          </span>

          <div className="mt-0.5 flex max-w-full items-center justify-center">
            {activePreset ? (
              <span
                className={`truncate text-xs tracking-wide text-foreground group-hover:text-white sm:text-sm ${
                  isPresetHighlighted ? 'font-normal' : 'font-light'
                }`}
              >
                {activePreset.name}
              </span>
            ) : (
              <span className="text-xs font-light tracking-wider text-muted-foreground sm:text-sm">
                —
              </span>
            )}
          </div>

          <ChevronRight
            className={`absolute right-1.5 h-3.5 w-3.5 transition group-hover:translate-x-0.5 sm:right-2.5 sm:h-4 sm:w-4 ${
              isPresetHighlighted
                ? 'text-primary/75 group-hover:text-primary'
                : 'text-foreground-subtle group-hover:text-foreground-secondary'
            }`}
            aria-hidden="true"
          />
        </button>

        {/* 2: Trainer (Auto Tempo / Bar Mute) */}
        <button
          type="button"
          onClick={onOpenTrainer}
          aria-label={`練習模式，目前狀態：${trainerSummary.text}，點擊設定`}
          className={`group relative flex min-w-0 flex-col items-center justify-center rounded-xl border px-4 py-2 transition active:scale-[0.99] sm:px-6 sm:py-2.5 ${
            isTrainerActive
              ? 'border-primary/55 bg-primary/[0.07] hover:border-primary/80 hover:bg-primary/[0.11]'
              : 'border-border bg-secondary hover:border-border-strong hover:bg-surface-elevated'
          }`}
        >
          <span
            className={`text-[10px] font-medium tracking-[0.16em] ${
              isTrainerActive ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            練習模式
          </span>

          <div className="mt-0.5 flex max-w-full items-center justify-center">
            <span
              className={`truncate text-xs tabular-nums tracking-wide sm:text-sm ${
                trainerSummary.highlight
                  ? 'font-normal text-foreground group-hover:text-white'
                  : 'font-light text-muted-foreground'
              }`}
            >
              {trainerSummary.text}
            </span>
          </div>

          <ChevronRight
            className={`absolute right-1.5 h-3.5 w-3.5 transition group-hover:translate-x-0.5 sm:right-2.5 sm:h-4 sm:w-4 ${
              isTrainerActive
                ? 'text-primary/75 group-hover:text-primary'
                : 'text-foreground-subtle group-hover:text-foreground-secondary'
            }`}
            aria-hidden="true"
          />
        </button>

        {/* 3: Timer (Stop after N bars or M:SS) */}
        <button
          type="button"
          onClick={onOpenTimer}
          aria-label={`計時結束，目前狀態：${timerSummary.text}，點擊設定`}
          className={`group relative flex min-w-0 flex-col items-center justify-center rounded-xl border px-4 py-2 transition active:scale-[0.99] sm:px-6 sm:py-2.5 ${
            isTimerActive
              ? 'border-primary/55 bg-primary/[0.07] hover:border-primary/80 hover:bg-primary/[0.11]'
              : 'border-border bg-secondary hover:border-border-strong hover:bg-surface-elevated'
          }`}
        >
          <span
            className={`text-[10px] font-medium tracking-[0.16em] ${
              isTimerActive ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            計時
          </span>

          <div className="mt-0.5 flex max-w-full items-center justify-center">
            <span
              className={`truncate text-xs tabular-nums tracking-wide sm:text-sm ${
                timerSummary.highlight
                  ? 'font-normal text-foreground group-hover:text-white'
                  : 'font-light text-muted-foreground'
              }`}
            >
              {timerSummary.text}
            </span>
          </div>

          <ChevronRight
            className={`absolute right-1.5 h-3.5 w-3.5 transition group-hover:translate-x-0.5 sm:right-2.5 sm:h-4 sm:w-4 ${
              isTimerActive
                ? 'text-primary/75 group-hover:text-primary'
                : 'text-foreground-subtle group-hover:text-foreground-secondary'
            }`}
            aria-hidden="true"
          />
        </button>

        {/* 4: Chord Cycle (Transposition) */}
        <button
          type="button"
          onClick={onOpenChordCycle}
          aria-label={`轉調，目前狀態：${chordSummary.text}，點擊設定`}
          className={`group relative flex min-w-0 flex-col items-center justify-center rounded-xl border px-4 py-2 transition active:scale-[0.99] sm:px-6 sm:py-2.5 ${
            isChordActive
              ? 'border-primary/55 bg-primary/[0.07] hover:border-primary/80 hover:bg-primary/[0.11]'
              : 'border-border bg-secondary hover:border-border-strong hover:bg-surface-elevated'
          }`}
        >
          <span
            className={`text-[10px] font-medium tracking-[0.16em] ${
              isChordActive ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            轉調
          </span>

          <div className="mt-0.5 flex max-w-full items-center justify-center">
            <span
              className={`truncate text-xs tabular-nums tracking-wide sm:text-sm ${
                chordSummary.highlight
                  ? 'font-normal text-foreground group-hover:text-white'
                  : 'font-light text-muted-foreground'
              }`}
            >
              {chordSummary.text}
            </span>
          </div>

          <ChevronRight
            className={`absolute right-1.5 h-3.5 w-3.5 transition group-hover:translate-x-0.5 sm:right-2.5 sm:h-4 sm:w-4 ${
              isChordActive
                ? 'text-primary/75 group-hover:text-primary'
                : 'text-foreground-subtle group-hover:text-foreground-secondary'
            }`}
            aria-hidden="true"
          />
        </button>
      </div>
    </section>
  );
}
