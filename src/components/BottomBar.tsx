import type { BeatUnit, Subdivision } from '../types/metronome';
import { SubdivisionIcon } from './SubdivisionIcon';

interface BottomBarProps {
  beatsPerBar: number;
  beatUnit: BeatUnit;
  subdivision: Subdivision;
  onOpenTimeSignature: () => void;
  onOpenSubdivision: () => void;
}

export function BottomBar({
  beatsPerBar,
  beatUnit,
  subdivision,
  onOpenTimeSignature,
  onOpenSubdivision,
}: BottomBarProps) {
  return (
    <footer className="bg-secondary px-5 pt-4 pb-[max(env(safe-area-inset-bottom),1.25rem)] sm:px-8 sm:pt-5">
      <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center">
        {/* Time Signature (left) */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenTimeSignature}
            aria-label={`目前拍號 ${beatsPerBar}/${beatUnit}，點擊變更拍號`}
            className="flex h-12 min-w-[76px] items-center justify-center rounded-xl px-3 text-2xl font-light tracking-wider text-foreground-secondary transition hover:bg-white/5 active:scale-95"
          >
            {beatsPerBar}/{beatUnit}
          </button>
        </div>

        {/* Center spacer reserved for overlapping Play/Pause button */}
        <div className="w-24 sm:w-28" aria-hidden="true" />

        {/* Subdivision (right) */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenSubdivision}
            aria-label={`目前切分每拍 ${subdivision} 響，點擊變更切分`}
            className="flex h-12 min-w-[76px] items-center justify-center rounded-xl px-3 text-foreground-secondary transition hover:bg-white/5 active:scale-95"
          >
            <SubdivisionIcon subdivision={subdivision} className="h-8 w-10" />
          </button>
        </div>
      </div>
    </footer>
  );
}
