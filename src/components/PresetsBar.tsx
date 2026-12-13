import { ChevronRight } from 'lucide-react';
import type { TrainerStatus } from '../audio/MetronomeEngine';
import type { MetronomePreset, TrainerSettings } from '../types/metronome';

interface PresetsBarProps {
  activePreset: MetronomePreset | null;
  presetCount: number;
  trainer: TrainerSettings;
  trainerStatus: TrainerStatus;
  isPlaying: boolean;
  onOpenPresets: () => void;
  onOpenTrainer: () => void;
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

export function PresetsBar({
  activePreset,
  presetCount,
  trainer,
  trainerStatus,
  isPlaying,
  onOpenPresets,
  onOpenTrainer,
}: PresetsBarProps) {
  const presetAriaLabel = activePreset
    ? `預設清單，目前使用：${activePreset.name}，點擊開啟管理`
    : `預設清單，尚未選擇預設（共 ${presetCount} 筆），點擊開啟管理`;

  const trainerSummary = getTrainerSummary(trainer, trainerStatus, isPlaying);
  const isTrainerActive = trainer.mode !== 'off';

  return (
    <section className="bg-[#303030] px-2 pt-2 pb-0">
      <div className="grid grid-cols-2 gap-2">
        {/* Left: Presets */}
        <button
          type="button"
          onClick={onOpenPresets}
          aria-label={presetAriaLabel}
          className="group relative flex min-w-0 flex-col items-center justify-center rounded-xl border border-[#525252] bg-[#303030] px-7 py-2.5 transition hover:border-[#6a6a6a] hover:bg-[#353535] active:scale-[0.99]"
        >
          <span className="text-[10px] font-medium tracking-[0.22em] text-[#9e9e9e] uppercase">
            PRESETS
          </span>

          <div className="mt-0.5 flex max-w-full items-center justify-center">
            {activePreset ? (
              <span className="truncate text-sm font-light tracking-wide text-[#e5e5e5] group-hover:text-white sm:text-base">
                {activePreset.name}
              </span>
            ) : (
              <span className="text-sm font-light tracking-wider text-[#8a8a8a] sm:text-base">
                —
              </span>
            )}
          </div>

          <ChevronRight
            className="absolute right-2.5 h-4 w-4 text-[#787878] transition group-hover:translate-x-0.5 group-hover:text-[#bdbdbd]"
            aria-hidden="true"
          />
        </button>

        {/* Right: Trainer (Auto Tempo / Bar Mute) */}
        <button
          type="button"
          onClick={onOpenTrainer}
          aria-label={`練習模式，目前狀態：${trainerSummary.text}，點擊設定`}
          className={`group relative flex min-w-0 flex-col items-center justify-center rounded-xl border px-7 py-2.5 transition active:scale-[0.99] ${
            isTrainerActive
              ? 'border-[#a6ff1a]/55 bg-[#a6ff1a]/[0.07] hover:border-[#a6ff1a]/80 hover:bg-[#a6ff1a]/[0.11]'
              : 'border-[#525252] bg-[#303030] hover:border-[#6a6a6a] hover:bg-[#353535]'
          }`}
        >
          <span
            className={`text-[10px] font-medium tracking-[0.18em] ${
              isTrainerActive ? 'text-[#a6ff1a]' : 'text-[#9e9e9e]'
            }`}
          >
            練習模式
          </span>

          <div className="mt-0.5 flex max-w-full items-center justify-center">
            <span
              className={`truncate text-sm tabular-nums tracking-wide sm:text-base ${
                trainerSummary.highlight
                  ? 'font-normal text-[#e5e5e5] group-hover:text-white'
                  : 'font-light text-[#8a8a8a]'
              }`}
            >
              {trainerSummary.text}
            </span>
          </div>

          <ChevronRight
            className={`absolute right-2.5 h-4 w-4 transition group-hover:translate-x-0.5 ${
              isTrainerActive
                ? 'text-[#a6ff1a]/75 group-hover:text-[#a6ff1a]'
                : 'text-[#787878] group-hover:text-[#bdbdbd]'
            }`}
            aria-hidden="true"
          />
        </button>
      </div>
    </section>
  );
}
