import { SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface TopBarProps {
  volume: number;
  muted: boolean;
  hasUpdate?: boolean;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
}

export function TopBar({
  volume,
  muted,
  hasUpdate = false,
  onVolumeChange,
  onToggleMute,
  onOpenSettings,
}: TopBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const clipPathId = useId();

  const updateFromClientX = (clientX: number) => {
    const el = sliderRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    onVolumeChange(Number(ratio.toFixed(2)));
  };

  const effectiveVolume = muted ? 0 : volume;
  const isSilent = muted || volume <= 0.01;
  const volumePercent = Math.round(effectiveVolume * 100);

  return (
    <header className="grid grid-cols-[1fr_auto_1fr] items-center bg-card px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-3 border-b-2 border-primary">
      {/* Left: Collapsible volume trigger + shadcn/ui popover */}
      <div className="flex items-center justify-start">
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger
            type="button"
            aria-label="音量控制"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition active:scale-90 ${
              isOpen
                ? 'border-primary bg-surface-elevated text-primary'
                : isSilent
                  ? 'border-destructive/70 text-destructive hover:border-destructive'
                  : 'border-muted-foreground/70 text-foreground-secondary hover:border-primary hover:text-primary'
            }`}
          >
            {isSilent ? (
              <VolumeX className="h-4 w-4 text-destructive" strokeWidth={1.8} />
            ) : (
              <Volume2 className="h-4 w-4" strokeWidth={1.8} />
            )}
          </PopoverTrigger>

          <PopoverContent
            align="start"
            sideOffset={10}
            aria-label="音量調整"
            className="w-auto flex-row items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2 text-foreground shadow-[0_12px_32px_rgba(0,0,0,0.6)] ring-0"
          >
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? '取消靜音' : '靜音'}
              aria-pressed={isSilent}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition active:scale-90 ${
                isSilent
                  ? 'bg-destructive/15 text-destructive'
                  : 'bg-surface-elevated text-foreground-secondary hover:text-white'
              }`}
            >
              {isSilent ? (
                <VolumeX className="h-4 w-4" strokeWidth={1.8} />
              ) : (
                <Volume2 className="h-4 w-4" strokeWidth={1.8} />
              )}
            </button>

            <div
              ref={sliderRef}
              role="slider"
              tabIndex={0}
              aria-label="音量"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={volumePercent}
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
              className="relative flex h-9 w-36 sm:w-40 shrink-0 cursor-pointer items-center touch-none"
            >
              {/* Background wedge */}
              <svg
                viewBox="0 0 100 20"
                preserveAspectRatio="none"
                className="h-4 w-full"
                aria-hidden="true"
              >
                <defs>
                  <clipPath id={clipPathId}>
                    <polygon points="0,12 100,2 100,18 0,14" />
                  </clipPath>
                </defs>
                <rect
                  x="0"
                  y="0"
                  width="100"
                  height="20"
                  fill="var(--border)"
                  clipPath={`url(#${clipPathId})`}
                />
                <rect
                  x="0"
                  y="0"
                  width={effectiveVolume * 100}
                  height="20"
                  fill="var(--primary)"
                  clipPath={`url(#${clipPathId})`}
                />
              </svg>
            </div>

            <span className="w-9 shrink-0 text-right text-xs font-medium tabular-nums text-foreground-secondary">
              {volumePercent}%
            </span>
          </PopoverContent>
        </Popover>
      </div>

      {/* Center: Title */}
      <h1 className="text-center text-lg font-light tracking-[0.14em] text-foreground-secondary">
        Metronome
      </h1>

      {/* Right: Settings button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={hasUpdate ? '開啟設定（有新版本可用）' : '開啟設定'}
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-muted-foreground/70 text-foreground-secondary transition active:scale-90 hover:border-primary hover:text-primary"
        >
          <SlidersHorizontal className="h-4 w-4" strokeWidth={1.8} />
          {hasUpdate && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-card"
            />
          )}
        </button>
      </div>
    </header>
  );
}
