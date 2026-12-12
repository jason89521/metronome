import { useEffect, useRef, useState } from 'react';
import { Minus, Pause, Play, Plus } from 'lucide-react';
import { MAX_BPM, MIN_BPM } from '../types/metronome';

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

  const stopHold = () => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    holdStepCountRef.current = 0;
  };

  useEffect(() => stopHold, []);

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

  return (
    <section className="relative bg-[#303030] px-2 pt-2 pb-0">
      {/* Main rounded panel card matching reference screenshot */}
      <div className="relative w-full rounded-xl border border-[#525252] bg-[#303030] px-5 pt-6 pb-8 sm:px-8 sm:pt-8 sm:pb-10">
        <div className="grid grid-cols-[1fr_auto] items-center gap-4 sm:grid-cols-2">
          {/* Left column: BPM readout + divider + - / + buttons */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={onOpenBpmSheet}
              aria-label={`目前速度 ${bpm} BPM，點擊快速調整`}
              className="group flex items-baseline justify-center gap-2 rounded-xl px-3 py-1 transition hover:bg-white/5 active:scale-95"
            >
              <span className="text-lg text-[#9e9e9e] font-light select-none" aria-hidden="true">
                ♩ =
              </span>
              <span className="text-6xl sm:text-7xl font-extralight tabular-nums tracking-tight text-[#e5e5e5] group-hover:text-white">
                {bpm}
              </span>
              <span className="text-xs font-medium tracking-widest text-[#9e9e9e]">BPM</span>
            </button>

            <div className="my-4 h-px w-full max-w-[200px] bg-[#4c4c4c] sm:max-w-[280px]" />

            <div className="flex w-full max-w-[200px] items-center justify-around sm:max-w-[280px]">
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
                className="flex h-12 w-14 items-center justify-center rounded-xl text-[#d6d6d6] transition hover:bg-white/5 active:scale-90 active:bg-white/10 disabled:opacity-30"
              >
                <Minus className="h-7 w-7" strokeWidth={1.6} />
              </button>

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
                className="flex h-12 w-14 items-center justify-center rounded-xl text-[#d6d6d6] transition hover:bg-white/5 active:scale-90 active:bg-white/10 disabled:opacity-30"
              >
                <Plus className="h-7 w-7" strokeWidth={1.6} />
              </button>
            </div>
          </div>

          {/* Right column: Concentric Tap Tempo button */}
          <div className="flex flex-col items-center pr-1 pb-6 sm:pr-10">
            <button
              type="button"
              onClick={handleTap}
              aria-label="Tap Tempo 敲擊測速"
              className={`relative flex h-28 w-28 items-center justify-center rounded-full border transition-all duration-100 active:scale-95 sm:h-36 sm:w-36 ${
                tapPulse
                  ? 'border-[#a6ff1a] bg-[#a6ff1a]/15 shadow-[0_0_24px_rgba(166,255,26,0.3)]'
                  : 'border-[#5a5a5a] bg-[#333333] hover:border-[#787878]'
              }`}
            >
              <span
                className={`flex h-16 w-16 items-center justify-center rounded-full border transition-colors sm:h-22 sm:w-22 ${
                  tapPulse ? 'border-[#a6ff1a]' : 'border-[#646464]'
                }`}
              >
                {/* Radial tap icon matching reference screenshot */}
                <svg
                  viewBox="0 0 36 36"
                  fill="none"
                  className={`h-8 w-8 transition-colors ${tapPulse ? 'text-[#a6ff1a]' : 'text-[#bdbdbd]'}`}
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="18" y2="12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="18" y1="24" x2="18" y2="30" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="7.5" y1="12" x2="12.7" y2="15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="23.3" y1="21" x2="28.5" y2="24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="28.5" y1="12" x2="23.3" y2="15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="12.7" y1="21" x2="7.5" y2="24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </span>
            </button>
            <span className="mt-1.5 text-[10px] tracking-[0.2em] text-[#8a8a8a] uppercase">
              TAP
            </span>
          </div>
        </div>

        {/* Floating Play / Pause button overlapping bottom-right edge */}
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? '暫停節拍器' : '開始播放節拍器'}
          className={`absolute right-4 -bottom-11 z-20 flex h-24 w-24 items-center justify-center rounded-full border shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-all active:scale-95 sm:right-6 sm:-bottom-12 sm:h-28 sm:w-28 ${
            isPlaying
              ? 'border-[#a6ff1a] bg-[#2a2f22] text-[#a6ff1a]'
              : 'border-[#636363] bg-[#363636] text-[#d6d6d6] hover:border-[#858585] hover:text-white'
          }`}
        >
          {isPlaying ? (
            <Pause className="h-10 w-10 fill-current" strokeWidth={1.5} />
          ) : (
            <Play className="ml-1.5 h-10 w-10 fill-current" strokeWidth={1.5} />
          )}
        </button>
      </div>
    </section>
  );
}
