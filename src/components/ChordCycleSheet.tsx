import { Minus, Plus } from 'lucide-react';
import {
  BARS_PER_CHORD_PRESETS,
  buildDeterministicKeySequence,
  CHORD_QUALITY_OPTIONS,
  CHORD_TEMPLATE_OPTIONS,
  getChordsForKey,
  KEY_DIRECTION_OPTIONS,
  KEY_MOVEMENT_OPTIONS,
  KEY_NAMES,
} from '../lib/chordCycle';
import type { ChordCycleSettings } from '../types/metronome';
import { BottomSheet } from './BottomSheet';

interface ChordCycleSheetProps {
  open: boolean;
  chordCycle: ChordCycleSettings;
  onChangeChordCycle: (next: ChordCycleSettings) => void;
  onClose: () => void;
}

function getPreviewSequence(settings: ChordCycleSettings): string[] {
  const formatUnit = (chords: string[]) => chords.join(' | ');

  if (settings.movement === 'random') {
    const startChords = getChordsForKey(
      settings.startKeyIndex,
      settings.template,
      settings.quality,
    );
    return [formatUnit(startChords), '隨機…'];
  }

  const keys = buildDeterministicKeySequence(
    settings.startKeyIndex,
    settings.movement,
    settings.direction,
  );
  const limit = settings.template === 'ii-V' ? 3 : 6;
  return keys
    .slice(0, limit)
    .map((k) => formatUnit(getChordsForKey(k, settings.template, settings.quality)));
}

export function ChordCycleSheet({
  open,
  chordCycle,
  onChangeChordCycle,
  onClose,
}: ChordCycleSheetProps) {
  const update = (patch: Partial<ChordCycleSettings>) => {
    onChangeChordCycle({ ...chordCycle, ...patch });
  };

  const previewChords = getPreviewSequence(chordCycle);
  const isCustomIntegerBars =
    chordCycle.barsPerChord !== 0.5 &&
    !BARS_PER_CHORD_PRESETS.some((p) => p.value === chordCycle.barsPerChord);
  const integerBars = chordCycle.barsPerChord === 0.5 ? 1 : Math.round(chordCycle.barsPerChord);

  return (
    <BottomSheet open={open} title="轉調" onClose={onClose}>
      <div className="flex flex-col gap-3.5">
        {/* Enable / Disable 2-way toggle */}
        <div
          role="tablist"
          aria-label="轉調開關"
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#454545] bg-[#1b1b1b] p-1"
        >
          {[
            { enabled: false, label: '關閉' },
            { enabled: true, label: '開啟' },
          ].map((option) => {
            const active = chordCycle.enabled === option.enabled;
            return (
              <button
                key={option.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => update({ enabled: option.enabled })}
                className={`rounded-lg py-2 text-xs font-medium tracking-wide transition active:scale-[0.98] sm:text-sm ${
                  active
                    ? 'bg-[#a6ff1a] text-[#1b1b1b] shadow-sm'
                    : 'text-[#bdbdbd] hover:text-white'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {!chordCycle.enabled ? (
          <div className="rounded-xl border border-dashed border-[#444444] bg-[#1f1f1f]/70 px-4 py-6 text-center">
            <p className="text-sm text-[#cfcfcf]">目前未啟用轉調提示</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#8a8a8a]">
              開啟後上方節拍圓點會切換為大字體和弦顯示與下一個和弦預告，適合練習 12 調 Lick 與 ii–V
              轉調循環。
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {/* Template */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#9e9e9e]">進行模板</span>
              <div className="grid grid-cols-2 gap-1.5">
                {CHORD_TEMPLATE_OPTIONS.map((opt) => {
                  const active = chordCycle.template === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ template: opt.id })}
                      className={`flex flex-col items-center rounded-xl border px-3 py-2 text-center transition active:scale-[0.98] ${
                        active
                          ? 'border-[#a6ff1a] bg-[#a6ff1a]/12 text-[#f0f0f0]'
                          : 'border-[#424242] bg-[#2a2a2a] text-[#bdbdbd] hover:border-[#5c5c5c]'
                      }`}
                    >
                      <span
                        className={`text-xs font-medium sm:text-sm ${
                          active ? 'text-[#a6ff1a]' : 'text-[#e5e5e5]'
                        }`}
                      >
                        {opt.label}
                      </span>
                      <span className="mt-0.5 text-[11px] text-[#8a8a8a]">{opt.example}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chord Quality (only for single template) */}
            {chordCycle.template === 'single' && (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#9e9e9e]">和弦品質</span>
                <div className="grid grid-cols-5 gap-1.5">
                  {CHORD_QUALITY_OPTIONS.map((opt) => {
                    const active = chordCycle.quality === opt.id;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => update({ quality: opt.id })}
                        className={`rounded-lg border py-1.5 text-xs font-medium transition active:scale-95 ${
                          active
                            ? 'border-[#a6ff1a] bg-[#a6ff1a] text-[#1b1b1b]'
                            : 'border-[#424242] bg-[#2a2a2a] text-[#d0d0d0] hover:border-[#5c5c5c]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Start Key */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#9e9e9e]">
                起始調{chordCycle.template === 'ii-V' ? '（大調主音）' : ''}
              </span>
              <div className="grid grid-cols-6 gap-1.5">
                {KEY_NAMES.map((keyName, idx) => {
                  const active = chordCycle.startKeyIndex === idx;
                  return (
                    <button
                      key={keyName}
                      type="button"
                      onClick={() => update({ startKeyIndex: idx })}
                      className={`rounded-lg border py-1.5 text-xs font-medium transition active:scale-95 ${
                        active
                          ? 'border-[#a6ff1a] bg-[#a6ff1a] text-[#1b1b1b]'
                          : 'border-[#424242] bg-[#2a2a2a] text-[#d6d6d6] hover:border-[#5c5c5c]'
                      }`}
                    >
                      {keyName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Root Movement */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#9e9e9e]">移動規則</span>
              <div className="grid grid-cols-4 gap-1.5">
                {KEY_MOVEMENT_OPTIONS.map((opt) => {
                  const active = chordCycle.movement === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ movement: opt.id })}
                      className={`rounded-lg border py-1.5 text-xs font-medium transition active:scale-95 ${
                        active
                          ? 'border-[#a6ff1a] bg-[#a6ff1a] text-[#1b1b1b]'
                          : 'border-[#424242] bg-[#2a2a2a] text-[#d0d0d0] hover:border-[#5c5c5c]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Direction (hidden when random) */}
            {chordCycle.movement !== 'random' && (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#9e9e9e]">方向</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {KEY_DIRECTION_OPTIONS.map((opt) => {
                    const active = chordCycle.direction === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => update({ direction: opt.id })}
                        className={`rounded-lg border py-1.5 text-xs font-medium transition active:scale-95 ${
                          active
                            ? 'border-[#a6ff1a] bg-[#a6ff1a] text-[#1b1b1b]'
                            : 'border-[#424242] bg-[#2a2a2a] text-[#d0d0d0] hover:border-[#5c5c5c]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Bars per chord */}
            <div className="flex flex-col gap-2 rounded-xl border border-[#424242] bg-[#2a2a2a] px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#e5e5e5]">每和弦長度</span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={chordCycle.barsPerChord === 0.5}
                    onClick={() => {
                      if (chordCycle.barsPerChord <= 1) {
                        update({ barsPerChord: 0.5 });
                      } else {
                        update({ barsPerChord: Math.max(1, integerBars - 1) });
                      }
                    }}
                    aria-label="減少每和弦長度"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#4c4c4c] bg-[#343434] text-[#d6d6d6] transition hover:border-[#6a6a6a] active:scale-90 disabled:opacity-30"
                  >
                    <Minus className="h-4 w-4" />
                  </button>

                  <span
                    className={`min-w-[3.75rem] text-center text-sm font-medium tabular-nums ${
                      isCustomIntegerBars || chordCycle.barsPerChord === 0.5
                        ? 'text-[#a6ff1a]'
                        : 'text-[#a6ff1a]'
                    }`}
                  >
                    {chordCycle.barsPerChord === 0.5 ? '半小節' : `${integerBars} 小節`}
                  </span>

                  <button
                    type="button"
                    disabled={chordCycle.barsPerChord >= 16}
                    onClick={() => {
                      if (chordCycle.barsPerChord === 0.5) {
                        update({ barsPerChord: 1 });
                      } else {
                        update({ barsPerChord: Math.min(16, integerBars + 1) });
                      }
                    }}
                    aria-label="增加每和弦長度"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#4c4c4c] bg-[#343434] text-[#d6d6d6] transition hover:border-[#6a6a6a] active:scale-90 disabled:opacity-30"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {BARS_PER_CHORD_PRESETS.map((preset) => {
                  const active = chordCycle.barsPerChord === preset.value;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => update({ barsPerChord: preset.value })}
                      className={`rounded-lg border py-1 text-xs font-medium transition active:scale-95 ${
                        active
                          ? 'border-[#a6ff1a] bg-[#a6ff1a]/15 text-[#a6ff1a]'
                          : 'border-[#484848] bg-[#1f1f1f] text-[#bdbdbd] hover:border-[#626262]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live sequence preview */}
            <div className="rounded-xl border border-[#3d3d3d] bg-[#1f1f1f] px-3.5 py-2.5 text-xs leading-relaxed text-[#9e9e9e]">
              <span className="mr-1.5 text-[#7c7c7c]">順序預覽</span>
              <span className="font-medium text-[#e5e5e5]">
                {previewChords.join(' → ')}
                {chordCycle.movement !== 'random' ? ' …' : ''}
              </span>
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
