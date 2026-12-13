import { ChevronRight } from 'lucide-react';
import type { MetronomePreset } from '../types/metronome';

interface PresetsBarProps {
  activePreset: MetronomePreset | null;
  isModified: boolean;
  presetCount: number;
  onOpenPresets: () => void;
}

export function PresetsBar({
  activePreset,
  isModified,
  presetCount,
  onOpenPresets,
}: PresetsBarProps) {
  const ariaLabel = activePreset
    ? `預設清單，目前使用：${activePreset.name}${isModified ? '（已修改）' : ''}，點擊開啟管理`
    : `預設清單，尚未選擇預設（共 ${presetCount} 筆），點擊開啟管理`;

  return (
    <section className="bg-[#303030] px-2 pt-2 pb-0">
      <button
        type="button"
        onClick={onOpenPresets}
        aria-label={ariaLabel}
        className="group relative flex w-full flex-col items-center justify-center rounded-xl border border-[#525252] bg-[#303030] px-10 py-2.5 transition hover:border-[#6a6a6a] hover:bg-[#353535] active:scale-[0.99]"
      >
        <span className="text-[10px] font-medium tracking-[0.22em] text-[#9e9e9e] uppercase">
          PRESETS
        </span>

        <div className="mt-0.5 flex max-w-full items-center justify-center gap-2">
          {activePreset ? (
            <>
              <span className="truncate text-base font-light tracking-wide text-[#e5e5e5] group-hover:text-white sm:text-lg">
                {activePreset.name}
              </span>
              {isModified && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#a6ff1a]/40 bg-[#a6ff1a]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#a6ff1a]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#a6ff1a]" aria-hidden="true" />
                  已修改
                </span>
              )}
            </>
          ) : (
            <span className="text-base font-light tracking-wider text-[#8a8a8a] sm:text-lg">
              —
            </span>
          )}
        </div>

        <ChevronRight
          className="absolute right-3.5 h-4 w-4 text-[#787878] transition group-hover:translate-x-0.5 group-hover:text-[#bdbdbd]"
          aria-hidden="true"
        />
      </button>
    </section>
  );
}
