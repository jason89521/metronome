import { useRef } from 'react';
import { SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';

interface TopBarProps {
  volume: number;
  muted: boolean;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
}

export function TopBar({
  volume,
  muted,
  onVolumeChange,
  onToggleMute,
  onOpenSettings,
}: TopBarProps) {
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const el = sliderRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    onVolumeChange(Number(ratio.toFixed(2)));
  };

  const effectiveVolume = muted ? 0 : volume;

  return (
    <header className="relative flex items-center justify-between bg-[#2b2b2b] px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-3 border-b-2 border-[#a6ff1a]">
      {/* Left: Mute toggle + wedge volume bar */}
      <div className="flex items-center gap-2.5 z-10">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? '取消靜音' : '靜音'}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#b8b8b8] transition active:scale-90 hover:text-white"
        >
          {muted || volume <= 0.01 ? (
            <VolumeX className="h-5 w-5 text-[#ff5c5c]" strokeWidth={1.75} />
          ) : (
            <Volume2 className="h-5 w-5" strokeWidth={1.75} />
          )}
        </button>

        <div
          ref={sliderRef}
          role="slider"
          tabIndex={0}
          aria-label="音量"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(effectiveVolume * 100)}
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            updateFromClientX(e.clientX);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
              e.preventDefault();
              onVolumeChange(Math.min(1, Number((volume + 0.05).toFixed(2))));
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
              e.preventDefault();
              onVolumeChange(Math.max(0, Number((volume - 0.05).toFixed(2))));
            }
          }}
          className="relative flex h-9 w-24 sm:w-28 cursor-pointer items-center touch-none"
        >
          {/* Background wedge */}
          <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="h-4 w-full">
            <defs>
              <clipPath id="volume-wedge-clip">
                <polygon points="0,12 100,2 100,18 0,14" />
              </clipPath>
            </defs>
            <rect x="0" y="0" width="100" height="20" fill="#4a4a4a" clipPath="url(#volume-wedge-clip)" />
            <rect
              x="0"
              y="0"
              width={effectiveVolume * 100}
              height="20"
              fill="#d8ff3b"
              clipPath="url(#volume-wedge-clip)"
            />
          </svg>
        </div>
      </div>

      {/* Center: Title */}
      <h1 className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-lg font-light tracking-[0.14em] text-[#d6d6d6]">
        Metronome
      </h1>

      {/* Right: Settings button */}
      <button
        type="button"
        onClick={onOpenSettings}
        aria-label="開啟設定"
        className="z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[#8a8a8a]/70 text-[#cfcfcf] transition active:scale-90 hover:border-[#a6ff1a] hover:text-[#a6ff1a]"
      >
        <SlidersHorizontal className="h-4 w-4" strokeWidth={1.8} />
      </button>
    </header>
  );
}
