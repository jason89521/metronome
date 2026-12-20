import { Minus, Pause, Play, Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_BPM, MIN_BPM } from '../types/metronome';

function getTempoMarking(bpm: number): string {
  if (bpm < 40) return 'Grave';
  if (bpm < 56) return 'Largo';
  if (bpm < 66) return 'Larghetto';
  if (bpm < 76) return 'Adagio';
  if (bpm < 80) return 'Andante';
  if (bpm < 92) return 'Andantino';
  if (bpm < 108) return 'Moderato';
  if (bpm < 120) return 'Allegretto';
  if (bpm < 156) return 'Allegro';
  if (bpm < 176) return 'Vivace';
  if (bpm < 200) return 'Presto';
  return 'Prestissimo';
}

interface ControlPanelProps {
  bpm: number;
  isPlaying: boolean;
  onAdjustBpm: (delta: number) => void;
  onOpenBpmSheet: () => void;
  onTapTempo: () => void;
  onTogglePlay: () => void;
}

export function ControlPanel({
  bpm,
  isPlaying,
  onAdjustBpm,
  onOpenBpmSheet,
  onTapTempo,
  onTogglePlay,
}: ControlPanelProps) {
  const [tapPulse, setTapPulse] = useState(false);
  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const holdStepCountRef = useRef(0);

  const stopHold = useCallback(() => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    holdStepCountRef.current = 0;
  }, []);

  useEffect(() => stopHold, [stopHold]);

  const startHold = (delta: number) => {
    stopHold();
    onAdjustBpm(delta);
    holdTimeoutRef.current = window.setTimeout(() => {
      holdIntervalRef.current = window.setInterval(() => {
        holdStepCountRef.current += 1;
        const multiplier = holdStepCountRef.current > 12 ? 5 : 1;
        onAdjustBpm(delta * multiplier);
      }, 75);
    }, 320);
  };

  const handleTap = () => {
    onTapTempo();
    setTapPulse(true);
    window.setTimeout(() => setTapPulse(false), 120);
  };

  const tempoMarking = getTempoMarking(bpm);

  return (
    <section className="relative bg-secondary px-2 pt-2 pb-0">
      {/* Main rounded panel card with inline-size container for fluid BPM scaling */}
      <div className="relative w-full rounded-xl border border-border bg-secondary px-3 pt-6 pb-5 sm:px-6 sm:pt-8 sm:pb-6 [container-type:inline-size]">
        {/* Top row: [ - ]  ♩ = BPM  [ + ] */}
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-1 sm:gap-4">
          <button
            type="button"
            disabled={bpm <= MIN_BPM}
            aria-label="降低 BPM"
            onPointerDown={(e) => {
              e.preventDefault();
              startHold(-1);
            }}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAdjustBpm(-1);
              }
            }}
            className="flex h-12 w-11 items-center justify-center rounded-xl text-foreground-secondary transition hover:bg-white/5 active:scale-90 active:bg-white/10 disabled:opacity-30 sm:h-14 sm:w-14"
          >
            <Minus className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.6} />
          </button>

          <div className="flex min-w-0 justify-center">
            <button
              type="button"
              onClick={onOpenBpmSheet}
              aria-label={`目前速度 ${bpm} BPM，點擊快速調整`}
              className="group flex items-center justify-center gap-2 rounded-xl px-2 py-1 whitespace-nowrap transition hover:bg-white/5 active:scale-95 sm:gap-3.5 sm:px-4"
            >
              <span
                className="inline-flex items-center gap-0.5 text-muted-foreground select-none"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 24 32"
                  fill="none"
                  className="h-6 w-4 sm:h-7 sm:w-5"
                  aria-hidden="true"
                >
                  <ellipse
                    cx="9.5"
                    cy="23.5"
                    rx="4.2"
                    ry="3"
                    transform="rotate(-18 9.5 23.5)"
                    fill="currentColor"
                  />
                  <path
                    d="M13.2 22.5V6.5"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="text-base leading-none font-light sm:text-xl">=</span>
              </span>
              <span className="text-[clamp(3.25rem,15cqi,4.75rem)] leading-none font-extralight tabular-nums tracking-tight text-foreground group-hover:text-white">
                {bpm}
              </span>
              <span className="text-[11px] leading-none font-medium tracking-widest text-muted-foreground sm:text-xs">
                BPM
              </span>
            </button>
          </div>

          <button
            type="button"
            disabled={bpm >= MAX_BPM}
            aria-label="提高 BPM"
            onPointerDown={(e) => {
              e.preventDefault();
              startHold(1);
            }}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAdjustBpm(1);
              }
            }}
            className="flex h-12 w-11 items-center justify-center rounded-xl text-foreground-secondary transition hover:bg-white/5 active:scale-90 active:bg-white/10 disabled:opacity-30 sm:h-14 sm:w-14"
          >
            <Plus className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.6} />
          </button>
        </div>

        {/* Horizontal divider */}
        <div className="mx-2 my-4 h-px bg-border sm:mx-4 sm:my-5" />

        {/* Bottom row: Tempo marking (left) | Play spacer (center) | TAP button (right) */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center">
          <div className="flex min-w-0 justify-center px-1">
            <span className="truncate text-[clamp(0.95rem,4.2cqi,1.25rem)] font-light italic tracking-wide text-muted-foreground select-none">
              {tempoMarking}
            </span>
          </div>

          {/* Spacer matching centered floating Play/Pause button */}
          <div className="w-24 sm:w-28" aria-hidden="true" />

          <div className="flex min-w-0 justify-center px-1">
            <button
              type="button"
              onClick={handleTap}
              aria-label="Tap Tempo 敲擊測速"
              className={`flex min-h-12 min-w-20 items-center justify-center rounded-xl px-4 py-2 text-base font-light tracking-[0.2em] uppercase transition-all duration-100 active:scale-95 sm:min-w-24 sm:text-lg ${
                tapPulse
                  ? 'bg-primary/15 text-primary shadow-[0_0_20px_rgba(166,255,26,0.28)]'
                  : 'text-foreground-secondary hover:bg-white/5 hover:text-white'
              }`}
            >
              TAP
            </button>
          </div>
        </div>

        {/* Floating Play / Pause button overlapping bottom-center edge */}
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? '暫停節拍器' : '開始播放節拍器'}
          className={`absolute left-1/2 -bottom-12 z-20 flex h-24 w-24 -translate-x-1/2 items-center justify-center rounded-full border shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-all active:scale-95 sm:-bottom-14 sm:h-28 sm:w-28 ${
            isPlaying
              ? 'border-primary bg-primary-surface text-primary'
              : 'border-border-strong bg-surface-elevated text-foreground-secondary hover:border-muted-foreground hover:text-white'
          }`}
        >
          {isPlaying ? (
            <Pause className="h-10 w-10 fill-current sm:h-11 sm:w-11" strokeWidth={1.5} />
          ) : (
            <Play className="ml-1.5 h-10 w-10 fill-current sm:h-11 sm:w-11" strokeWidth={1.5} />
          )}
        </button>
      </div>
    </section>
  );
}
