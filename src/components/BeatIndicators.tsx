import type { BeatAccent } from '../types/metronome';

interface BeatIndicatorsProps {
  accents: BeatAccent[];
  activeBeat: number | null;
  isPlaying: boolean;
  onCycleAccent: (index: number) => void;
}

const ACCENT_LABEL: Record<BeatAccent, string> = {
  accent: '強音',
  normal: '普通音',
  mute: '靜音',
};

export function BeatIndicators({
  accents,
  activeBeat,
  isPlaying,
  onCycleAccent,
}: BeatIndicatorsProps) {
  const count = accents.length;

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
          const isActive = isPlaying && activeBeat === index;
          const isMuted = accent === 'mute';
          const isAccented = accent === 'accent';

          let dotClass = '';
          if (isMuted) {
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

      <p className="mt-5 text-xs tracking-wide text-[#6e6e6e] sm:mt-8">
        點擊圓點切換：強音 &gt; / 普通 / 靜音
      </p>
    </section>
  );
}
