import type { ChordCycleStatus, TimerStatus, TrainerStatus } from '../audio/MetronomeEngine';
import { getDirectionShortLabel, getMovementShortLabel, getPreviewChords } from '../lib/chordCycle';
import type { BeatAccent, ChordCycleSettings } from '../types/metronome';

interface BeatIndicatorsProps {
  accents: BeatAccent[];
  activeBeat: number | null;
  isPlaying: boolean;
  trainerStatus: TrainerStatus;
  timerStatus: TimerStatus;
  timerCompleted: boolean;
  trainerCompleted: boolean;
  chordCycle: ChordCycleSettings;
  chordCycleStatus: ChordCycleStatus | null;
  onCycleAccent: (index: number) => void;
  onOpenChordCycle: () => void;
}

const ACCENT_LABEL: Record<BeatAccent, string> = {
  accent: '強音',
  normal: '普通音',
  mute: '靜音',
};

function formatCountdownText(seconds?: number): string {
  const sec = Math.max(0, seconds ?? 0);
  if (sec < 60) return `${sec} 秒`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m} 分 ${String(s).padStart(2, '0')} 秒`;
}

function formatCountdownCompact(seconds?: number): string {
  const sec = Math.max(0, seconds ?? 0);
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function getTimerBanner(status: TimerStatus, compact: boolean): string | null {
  if (status.mode === 'bars') {
    return compact
      ? `計時 ${status.currentBar ?? 1}/${status.totalBars ?? 1} 小節`
      : `計時 · 第 ${status.currentBar ?? 1} / ${status.totalBars ?? 1} 小節`;
  }
  if (status.mode === 'time') {
    return compact
      ? `計時 剩 ${formatCountdownCompact(status.remainingSeconds)}`
      : `計時 · 剩 ${formatCountdownText(status.remainingSeconds)}`;
  }
  return null;
}

function getTrainerBanner(
  status: TrainerStatus,
  compact: boolean,
): { text: string; accent: boolean } | null {
  switch (status.phase) {
    case 'tempo-practice':
      return {
        text: compact
          ? `加速 剩 ${formatCountdownCompact(status.remainingSeconds)}`
          : `自動加速 · 剩 ${formatCountdownText(status.remainingSeconds)}${
              status.nextBpm ? ` → ${status.nextBpm} BPM` : ''
            }`,
        accent: false,
      };
    case 'tempo-final':
      return {
        text: compact
          ? `達標 剩 ${formatCountdownCompact(status.remainingSeconds)}`
          : `目標速度 · 剩 ${formatCountdownText(status.remainingSeconds)} → 停止`,
        accent: false,
      };
    case 'tempo-rest':
      return {
        text: compact
          ? `休息 剩 ${formatCountdownCompact(status.remainingSeconds)}`
          : `休息中 · 剩 ${formatCountdownText(status.remainingSeconds)}${
              status.nextBpm ? ` → ${status.nextBpm} BPM` : ''
            }`,
        accent: true,
      };
    case 'tempo-countin':
      return {
        text: compact ? `預備拍 ${status.nextBpm ?? ''}` : `預備拍 · ${status.nextBpm ?? ''} BPM`,
        accent: true,
      };
    case 'tempo-done':
      return {
        text: compact
          ? `已達 ${status.targetBpm ?? ''} BPM`
          : `已達目標速度${status.targetBpm ? ` · ${status.targetBpm} BPM` : ''}`,
        accent: false,
      };
    case 'mute-play':
      return {
        text: compact
          ? `發聲 ${status.currentBar ?? 1}/${status.totalBars ?? 1}`
          : `發聲小節 · 第 ${status.currentBar ?? 1} / ${status.totalBars ?? 1} 小節`,
        accent: false,
      };
    case 'mute-silent':
      return {
        text: compact
          ? `靜音 ${status.currentBar ?? 1}/${status.totalBars ?? 1}`
          : `靜音小節 · 第 ${status.currentBar ?? 1} / ${status.totalBars ?? 1} 小節`,
        accent: true,
      };
    default:
      return null;
  }
}

export function BeatIndicators({
  accents,
  activeBeat,
  isPlaying,
  trainerStatus,
  timerStatus,
  timerCompleted,
  trainerCompleted,
  chordCycle,
  chordCycleStatus,
  onCycleAccent,
  onOpenChordCycle,
}: BeatIndicatorsProps) {
  const count = accents.length;
  const isLightsOut =
    isPlaying && (trainerStatus.phase === 'mute-silent' || trainerStatus.phase === 'tempo-rest');

  // Responsive dot sizing & wrapping for 1..12 beats on mobile screens
  const sizeClass =
    count <= 4
      ? 'h-16 w-16 sm:h-20 sm:w-20'
      : count <= 8
        ? 'h-14 w-14 sm:h-16 sm:w-16'
        : 'h-12 w-12 sm:h-14 sm:w-14';

  const maxColsClass =
    count <= 4 ? 'grid-cols-4' : count <= 6 ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-4';

  const gridStyle =
    count < 4 ? { gridTemplateColumns: `repeat(${count}, minmax(0, auto))` } : undefined;

  const hasTrainer = isPlaying && trainerStatus.phase !== 'off';
  const hasTimer = isPlaying && timerStatus.mode !== 'off';
  const bothActive = hasTrainer && hasTimer;

  let statusBanner: { text: string; accent: boolean } | null = null;
  if (isPlaying) {
    const trainerPart = getTrainerBanner(trainerStatus, bothActive);
    const timerPart = getTimerBanner(timerStatus, bothActive);
    if (trainerPart && timerPart) {
      statusBanner = {
        text: `${trainerPart.text} · ${timerPart}`,
        accent: trainerPart.accent,
      };
    } else if (trainerPart) {
      statusBanner = trainerPart;
    } else if (timerPart) {
      statusBanner = { text: timerPart, accent: false };
    }
  } else if (timerCompleted) {
    statusBanner = { text: '計時結束', accent: true };
  } else if (trainerCompleted) {
    statusBanner = { text: '練習完成', accent: true };
  }

  const previewChords = chordCycle.enabled ? getPreviewChords(chordCycle) : null;
  const isAutoAdvance = chordCycle.autoAdvanceMovement && chordCycle.movement !== 'random';
  const activeChordDisplay = chordCycle.enabled
    ? isPlaying && chordCycleStatus?.enabled
      ? {
          currentChords: chordCycleStatus.currentChords,
          activeChordIndex: chordCycleStatus.activeChordIndex,
          nextChords: chordCycleStatus.nextChords,
          progressPercent: chordCycleStatus.standby
            ? 0
            : chordCycleStatus.countIn
              ? Math.min(
                  100,
                  Math.round(
                    ((chordCycleStatus.beatIndexInChord + 1) /
                      Math.max(1, chordCycleStatus.totalBeatsInChord)) *
                      100,
                  ),
                )
              : Math.min(
                  100,
                  Math.round(
                    ((chordCycleStatus.activeChordIndex +
                      (chordCycleStatus.beatIndexInChord + 1) /
                        Math.max(1, chordCycleStatus.totalBeatsInChord)) /
                      Math.max(1, chordCycleStatus.currentChords.length)) *
                      100,
                  ),
                ),
          standby: chordCycleStatus.standby,
          countIn: chordCycleStatus.countIn,
          countInBeat: chordCycleStatus.beatIndexInChord + 1,
          countInTotalBeats: chordCycleStatus.totalBeatsInChord,
          currentMovement: chordCycleStatus.currentMovement,
          nextMovement: chordCycleStatus.nextMovement,
        }
      : {
          currentChords: previewChords?.currentChords ?? ['C'],
          activeChordIndex: 0,
          nextChords: previewChords?.nextChords ?? ['C'],
          progressPercent: 0,
          standby: false,
          countIn: false,
          countInBeat: 1,
          countInTotalBeats: Math.max(1, accents.length),
          currentMovement: chordCycle.movement,
          nextMovement: null,
        }
    : null;

  const currentChordLabel = activeChordDisplay ? activeChordDisplay.currentChords.join(' | ') : '';
  const nextChordLabel = activeChordDisplay ? activeChordDisplay.nextChords.join(' | ') : '';
  const isPairedDisplay = (activeChordDisplay?.currentChords.length ?? 0) > 1;
  const isChordDimmed = Boolean(activeChordDisplay?.standby || activeChordDisplay?.countIn);
  const currentMovementLabel = activeChordDisplay
    ? getMovementShortLabel(activeChordDisplay.currentMovement)
    : '';
  const directionLabel = getDirectionShortLabel(chordCycle.direction);
  const nextMovementLabel = activeChordDisplay?.nextMovement
    ? getMovementShortLabel(activeChordDisplay.nextMovement)
    : null;

  return (
    <section
      aria-label={chordCycle.enabled ? '轉調和弦顯示區' : '節拍指示區'}
      className="flex min-h-0 flex-1 flex-col items-center justify-center bg-background px-5 py-4"
    >
      {activeChordDisplay ? (
        <button
          type="button"
          onClick={onOpenChordCycle}
          aria-label={
            activeChordDisplay.countIn
              ? `預備拍第 ${activeChordDisplay.countInBeat} 拍，共 ${activeChordDisplay.countInTotalBeats} 拍，即將進入 ${currentChordLabel}，點擊開啟轉調設定`
              : `目前和弦 ${currentChordLabel}，下一個 ${nextChordLabel}，點擊開啟轉調設定`
          }
          className="group flex w-full max-w-md flex-col items-center justify-center rounded-2xl px-3 py-2 transition active:scale-[0.99]"
        >
          <div className="mb-1.5 flex h-5 items-center justify-center">
            {activeChordDisplay.standby ? (
              <span className="text-[11px] font-medium tracking-[0.18em] text-primary/80 uppercase">
                {isAutoAdvance ? `即將開始 · ${currentMovementLabel}` : '即將開始'}
              </span>
            ) : activeChordDisplay.countIn ? (
              <span className="text-xs font-medium tabular-nums tracking-[0.12em] text-primary">
                預備拍 · {activeChordDisplay.countInBeat} / {activeChordDisplay.countInTotalBeats}
                {isAutoAdvance ? ` · ${currentMovementLabel}` : ''}
              </span>
            ) : isAutoAdvance ? (
              <span className="text-xs font-medium tracking-[0.12em] text-muted-foreground">
                {currentMovementLabel} · {directionLabel}
              </span>
            ) : null}
          </div>

          {isPairedDisplay ? (
            <div className="grid w-full grid-cols-[1fr_auto_1fr] items-baseline gap-x-3 sm:gap-x-5">
              {activeChordDisplay.currentChords.map((chord, idx) => {
                const isChordActive =
                  isPlaying && !isChordDimmed && idx === activeChordDisplay.activeChordIndex;
                const chordColorClass = isChordDimmed
                  ? 'text-muted-foreground'
                  : isPlaying
                    ? isChordActive
                      ? 'text-foreground'
                      : 'text-foreground-subtle'
                    : 'text-foreground-secondary';

                return (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: ii-V slot position is fixed (0 or 1)
                    key={`${chord}-${idx}`}
                    className={`text-5xl leading-none font-semibold tracking-tight transition-colors duration-100 sm:text-6xl ${
                      idx === 0 ? 'col-start-1 text-right' : 'col-start-3 text-left'
                    } ${chordColorClass}`}
                  >
                    {chord}
                  </span>
                );
              })}
              <span
                aria-hidden="true"
                className="col-start-2 row-start-1 text-3xl font-extralight text-border-subtle sm:text-4xl"
              >
                |
              </span>
            </div>
          ) : (
            <div
              className={`text-6xl leading-none font-semibold tracking-tight transition-colors duration-150 sm:text-7xl ${
                isChordDimmed
                  ? 'text-muted-foreground'
                  : isPlaying
                    ? 'text-foreground'
                    : 'text-foreground-secondary'
              }`}
            >
              {activeChordDisplay.currentChords[0]}
            </div>
          )}

          {/* Subtle chord progress bar */}
          <div
            aria-hidden="true"
            className="relative mt-4 h-1 w-48 overflow-hidden rounded-full bg-card sm:mt-5 sm:w-64"
          >
            <div
              className={`h-full rounded-full transition-[width] duration-100 ease-out ${
                activeChordDisplay.countIn ? 'bg-primary/60' : 'bg-primary'
              }`}
              style={{ width: `${activeChordDisplay.progressPercent}%` }}
            />
            {isPairedDisplay && !activeChordDisplay.countIn && (
              <span className="absolute top-0 bottom-0 left-1/2 w-0.5 -translate-x-1/2 bg-background" />
            )}
          </div>

          {/* Next chord / key preview */}
          <div className="mt-3 flex items-center gap-2 sm:mt-3.5">
            <span className="text-[11px] font-medium tracking-[0.16em] text-foreground-subtle uppercase">
              NEXT
            </span>
            <span className="text-xl font-medium tracking-tight text-primary/90 sm:text-2xl">
              {nextChordLabel}
            </span>
            {nextMovementLabel && (
              <span className="rounded-full border border-primary/40 bg-primary/12 px-2 py-0.5 text-[11px] font-medium tracking-wide text-primary">
                → {nextMovementLabel}
              </span>
            )}
          </div>
        </button>
      ) : (
        <div
          className={`grid place-items-center gap-x-5 gap-y-5 sm:gap-x-8 sm:gap-y-6 ${count >= 4 ? maxColsClass : ''}`}
          style={gridStyle}
        >
          {accents.map((accent, index) => {
            const isActive = isPlaying && !isLightsOut && activeBeat === index;
            const isMuted = accent === 'mute';
            const isAccented = accent === 'accent';

            let dotClass = '';
            if (isLightsOut) {
              dotClass = isMuted
                ? 'border-2 border-border-subtle bg-transparent opacity-30 scale-95'
                : 'bg-primary opacity-12 scale-95';
            } else if (isMuted) {
              dotClass = isActive
                ? 'border-2 border-primary bg-primary-surface scale-110 shadow-[0_0_20px_rgba(166,255,26,0.35)]'
                : 'border-2 border-border bg-transparent opacity-60';
            } else if (isPlaying) {
              dotClass = isActive
                ? 'bg-primary-hover scale-115 shadow-[0_0_32px_rgba(166,255,26,0.65)]'
                : 'bg-primary opacity-25 scale-95';
            } else {
              dotClass = 'bg-primary opacity-95 hover:opacity-100';
            }

            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: beat position is the stable identity
                key={index}
                type="button"
                onClick={() => onCycleAccent(index)}
                aria-label={`第 ${index + 1} 拍：${ACCENT_LABEL[accent]}，點擊切換`}
                className={`relative flex items-center justify-center rounded-full transition-all duration-75 active:scale-90 ${sizeClass} ${dotClass}`}
              >
                {isAccented && (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-7 w-7 text-primary-foreground"
                    aria-hidden="true"
                  >
                    <path
                      d="M7 6L18 12L7 18"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                {isMuted && (
                  <span className="h-1.5 w-1.5 rounded-full bg-border-strong" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {statusBanner ? (
        <p
          aria-live="polite"
          className={`mt-4 max-w-full truncate rounded-full border px-3 py-1 text-xs font-medium tabular-nums tracking-wide sm:mt-6 ${
            statusBanner.accent
              ? 'border-primary/50 bg-primary/12 text-primary'
              : 'border-border-subtle bg-card text-foreground-secondary'
          }`}
        >
          {statusBanner.text}
        </p>
      ) : (
        <p className="mt-4 text-xs tracking-wide text-foreground-subtle sm:mt-6">
          {chordCycle.enabled ? '點擊和弦區調整轉調設定' : '點擊圓點切換：強音 > / 普通 / 靜音'}
        </p>
      )}
    </section>
  );
}
