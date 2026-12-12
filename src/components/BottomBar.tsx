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
    <footer className="bg-[#303030] px-4 pt-3 pb-[max(env(safe-area-inset-bottom),1.1rem)]">
      <div className="mx-auto grid max-w-lg grid-cols-3 items-center">
        {/* Time Signature */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenTimeSignature}
            aria-label={`目前拍號 ${beatsPerBar}/${beatUnit}，點擊變更拍號`}
            className="flex h-12 min-w-[76px] items-center justify-center rounded-xl px-3 text-2xl font-light tracking-wider text-[#d8d8d8] transition hover:bg-white/5 active:scale-95"
          >
            {beatsPerBar}/{beatUnit}
          </button>
        </div>

        {/* Subdivision */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onOpenSubdivision}
            aria-label={`目前切分每拍 ${subdivision} 響，點擊變更切分`}
            className="flex h-12 min-w-[76px] items-center justify-center rounded-xl px-3 text-[#d8d8d8] transition hover:bg-white/5 active:scale-95"
          >
            <SubdivisionIcon subdivision={subdivision} className="h-8 w-10" />
          </button>
        </div>

        {/* Right spacer reserved for overlapping Play/Pause button */}
        <div aria-hidden="true" />
      </div>
    </footer>
  );
}
