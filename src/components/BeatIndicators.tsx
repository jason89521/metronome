import type { TrainerStatus } from '../audio/MetronomeEngine';
import type { BeatAccent } from '../types/metronome';

interface BeatIndicatorsProps {
  accents: BeatAccent[];
  activeBeat: number | null;
  isPlaying: boolean;
  trainerStatus: TrainerStatus;
  onCycleAccent: (index: number) => void;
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

function getTrainerBanner(status: TrainerStatus): { text: string; accent: boolean } | null {
  switch (status.phase) {
    case 'tempo-practice':
      return {
        text: `自動加速 · 剩 ${formatCountdownText(status.remainingSeconds)}${
          status.nextBpm ? ` → ${status.nextBpm} BPM` : ''
        }`,
        accent: false,
      };
    case 'tempo-rest':
      return {
        text: `休息中 · 剩 ${formatCountdownText(status.remainingSeconds)}${
          status.nextBpm ? ` → ${status.nextBpm} BPM` : ''
        }`,
        accent: true,
      };
    case 'tempo-countin':
      return {
        text: `預備拍 · ${status.nextBpm ?? ''} BPM`,
        accent: true,
      };
    case 'tempo-done':
      return {
        text: `已達目標速度${status.targetBpm ? ` · ${status.targetBpm} BPM` : ''}`,
        accent: false,
      };
    case 'mute-play':
      return {
        text: `發聲小節 · 第 ${status.currentBar ?? 1} / ${status.totalBars ?? 1} 小節`,
        accent: false,
      };
    case 'mute-silent':
      return {
        text: `靜音小節 · 第 ${status.currentBar ?? 1} / ${status.totalBars ?? 1} 小節`,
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
  onCycleAccent,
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
    count < 4
      ? { gridTemplateColumns: `repeat(${count}, minmax(0, auto))` }
      : undefined;

  const trainerBanner = isPlaying ? getTrainerBanner(trainerStatus) : null;

  return (
    <section
      aria-label="節拍指示區"
      className="flex min-h-0 flex-1 flex-col items-center justify-center bg-[#1b1b1b] px-5 py-4"
    >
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
              ? 'border-2 border-[#3a3a3a] bg-transparent opacity-30 scale-95'
              : 'bg-[#a6ff1a] opacity-12 scale-95';
          } else if (isMuted) {
            dotClass = isActive
              ? 'border-2 border-[#a6ff1a] bg-[#2a3319] scale-110 shadow-[0_0_20px_rgba(166,255,26,0.35)]'
              : 'border-2 border-[#525252] bg-transparent opacity-60';
          } else if (isPlaying) {
            dotClass = isActive
              ? 'bg-[#b2ff2e] scale-115 shadow-[0_0_32px_rgba(166,255,26,0.65)]'
              : 'bg-[#a6ff1a] opacity-25 scale-95';
          } else {
            dotClass = 'bg-[#a6ff1a] opacity-95 hover:opacity-100';
          }

          return (
            <button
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
                  className="h-7 w-7 text-[#1b1b1b]"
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
                <span className="h-1.5 w-1.5 rounded-full bg-[#666666]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {trainerBanner ? (
        <p
          aria-live="polite"
          className={`mt-5 rounded-full border px-3 py-1 text-xs font-medium tabular-nums tracking-wide sm:mt-8 ${
            trainerBanner.accent
              ? 'border-[#a6ff1a]/50 bg-[#a6ff1a]/12 text-[#a6ff1a]'
              : 'border-[#3d3d3d] bg-[#242424] text-[#bdbdbd]'
          }`}
        >
          {trainerBanner.text}
        </p>
      ) : (
        <p className="mt-5 text-xs tracking-wide text-[#6e6e6e] sm:mt-8">
          點擊圓點切換：強音 &gt; / 普通 / 靜音
        </p>
      )}
    </section>
  );
}
