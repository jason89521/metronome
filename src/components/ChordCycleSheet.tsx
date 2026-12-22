import { Minus, Plus } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import type {
  ChordCycleSettings,
  ChordQuality,
  KeyDirection,
  KeyMovement,
} from '../types/metronome';
import { BottomSheet } from './BottomSheet';
import { CollapsiblePanel } from './CollapsiblePanel';

const NONE_QUALITY_VALUE = 'none';

const CHORD_QUALITY_SELECT_ITEMS = CHORD_QUALITY_OPTIONS.map((opt) => ({
  value: opt.id === '' ? NONE_QUALITY_VALUE : opt.id,
  label: opt.label,
}));

const START_KEY_SELECT_ITEMS = KEY_NAMES.map((keyName, idx) => ({
  value: String(idx),
  label: keyName,
}));

const KEY_MOVEMENT_SELECT_ITEMS = KEY_MOVEMENT_OPTIONS.map((opt) => ({
  value: opt.id,
  label: opt.label,
}));

const KEY_DIRECTION_SELECT_ITEMS = KEY_DIRECTION_OPTIONS.map((opt) => ({
  value: opt.id,
  label: opt.label,
}));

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
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-border-subtle bg-background p-1"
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
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-foreground-secondary hover:text-white'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div>
          <CollapsiblePanel open={!chordCycle.enabled}>
            <div className="rounded-xl border border-dashed border-border-subtle bg-background/70 px-4 py-6 text-center">
              <p className="text-sm text-foreground-secondary">目前未啟用轉調提示</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                開啟後上方節拍圓點會切換為大字體和弦顯示與下一個和弦預告，適合練習 12 調 Lick 與
                ii–V 轉調循環。
              </p>
            </div>
          </CollapsiblePanel>

          <CollapsiblePanel open={chordCycle.enabled}>
            <div className="flex flex-col gap-3">
              {/* Template */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">進行模板</span>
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
                            ? 'border-primary bg-primary/12 text-foreground'
                            : 'border-border-subtle bg-card text-foreground-secondary hover:border-border-strong'
                        }`}
                      >
                        <span
                          className={`text-xs font-medium sm:text-sm ${
                            active ? 'text-primary' : 'text-foreground'
                          }`}
                        >
                          {opt.label}
                        </span>
                        <span className="mt-0.5 text-[11px] text-muted-foreground">
                          {opt.example}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Key & Movement Settings Card */}
              <div className="rounded-xl border border-border-subtle bg-card">
                {/* Chord Type (only for single template) */}
                <CollapsiblePanel open={chordCycle.template === 'single'}>
                  <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-3.5 py-2.5">
                    <span className="text-sm font-medium text-foreground">和弦類型</span>
                    <Select
                      items={CHORD_QUALITY_SELECT_ITEMS}
                      value={chordCycle.quality === '' ? NONE_QUALITY_VALUE : chordCycle.quality}
                      onValueChange={(val) => {
                        if (val !== null) {
                          update({
                            quality: val === NONE_QUALITY_VALUE ? '' : (val as ChordQuality),
                          });
                        }
                      }}
                    >
                      <SelectTrigger
                        aria-label="和弦類型"
                        className="h-9 w-32 border-border bg-surface-elevated text-foreground hover:border-border-strong"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent align="end" alignItemWithTrigger={false} sideOffset={6}>
                        <SelectGroup>
                          {CHORD_QUALITY_SELECT_ITEMS.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                </CollapsiblePanel>

                {/* Start Key */}
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="flex flex-wrap items-baseline gap-1">
                    <span className="text-sm font-medium text-foreground">起始調</span>
                    {chordCycle.template === 'ii-V' && (
                      <span className="text-xs text-muted-foreground">（大調主音）</span>
                    )}
                  </div>
                  <Select
                    items={START_KEY_SELECT_ITEMS}
                    value={String(chordCycle.startKeyIndex)}
                    onValueChange={(val) => {
                      if (val !== null) {
                        update({ startKeyIndex: Number(val) });
                      }
                    }}
                  >
                    <SelectTrigger
                      aria-label="起始調"
                      className="h-9 w-32 border-border bg-surface-elevated text-foreground hover:border-border-strong"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="end" alignItemWithTrigger={false} sideOffset={6}>
                      <SelectGroup>
                        {START_KEY_SELECT_ITEMS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                {/* Root Movement */}
                <div className="flex items-center justify-between gap-3 border-t border-border-subtle px-3.5 py-2.5">
                  <span className="text-sm font-medium text-foreground">移動規則</span>
                  <Select
                    items={KEY_MOVEMENT_SELECT_ITEMS}
                    value={chordCycle.movement}
                    onValueChange={(val) => {
                      if (val !== null) {
                        update({ movement: val as KeyMovement });
                      }
                    }}
                  >
                    <SelectTrigger
                      aria-label="移動規則"
                      className="h-9 w-32 border-border bg-surface-elevated text-foreground hover:border-border-strong"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="end" alignItemWithTrigger={false} sideOffset={6}>
                      <SelectGroup>
                        {KEY_MOVEMENT_SELECT_ITEMS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                {/* Direction & Auto-advance (hidden when random) */}
                <CollapsiblePanel open={chordCycle.movement !== 'random'}>
                  <div className="flex items-center justify-between gap-3 border-t border-border-subtle px-3.5 py-2.5">
                    <span className="text-sm font-medium text-foreground">方向</span>
                    <Select
                      items={KEY_DIRECTION_SELECT_ITEMS}
                      value={chordCycle.direction}
                      onValueChange={(val) => {
                        if (val !== null) {
                          update({ direction: val as KeyDirection });
                        }
                      }}
                    >
                      <SelectTrigger
                        aria-label="方向"
                        className="h-9 w-32 border-border bg-surface-elevated text-foreground hover:border-border-strong"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent align="end" alignItemWithTrigger={false} sideOffset={6}>
                        <SelectGroup>
                          {KEY_DIRECTION_SELECT_ITEMS.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-1.5 border-t border-border-subtle px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">循環方式</span>

                      <fieldset
                        aria-label="循環方式"
                        className="flex overflow-hidden rounded-lg border border-border bg-background"
                      >
                        {[
                          { value: false, label: '固定' },
                          { value: true, label: '依序遞進' },
                        ].map((option) => {
                          const active = chordCycle.autoAdvanceMovement === option.value;
                          return (
                            <button
                              key={option.label}
                              type="button"
                              aria-pressed={active}
                              onClick={() => update({ autoAdvanceMovement: option.value })}
                              className={`px-2.5 py-1 text-xs font-medium transition ${
                                active
                                  ? 'bg-primary text-primary-foreground'
                                  : 'text-muted-foreground hover:text-white'
                              }`}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </fieldset>
                    </div>

                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      {chordCycle.autoAdvanceMovement
                        ? '每回到起始調即切換下一個移動規則'
                        : '維持單一移動規則反覆循環。'}
                    </p>
                  </div>
                </CollapsiblePanel>
              </div>

              {/* Bars per chord */}
              <div className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-card px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">每和弦長度</span>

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
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-elevated text-foreground-secondary transition hover:border-border-strong active:scale-90 disabled:opacity-30"
                    >
                      <Minus className="h-4 w-4" />
                    </button>

                    <span
                      className={`min-w-[3.75rem] text-center text-sm font-medium tabular-nums ${
                        isCustomIntegerBars || chordCycle.barsPerChord === 0.5
                          ? 'text-primary'
                          : 'text-primary'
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
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-elevated text-foreground-secondary transition hover:border-border-strong active:scale-90 disabled:opacity-30"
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
                            ? 'border-primary bg-primary/15 text-primary'
                            : 'border-border bg-background text-foreground-secondary hover:border-border-strong'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Count-in bar before key change */}
              <div className="flex flex-col gap-1.5 rounded-xl border border-border-subtle bg-card px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">換調預備拍</span>

                  <fieldset
                    aria-label="換調預備拍"
                    className="flex overflow-hidden rounded-lg border border-border bg-background"
                  >
                    {[
                      { value: true, label: '1 小節' },
                      { value: false, label: '無縫' },
                    ].map((option) => {
                      const active = chordCycle.countInBar === option.value;
                      return (
                        <button
                          key={option.label}
                          type="button"
                          aria-pressed={active}
                          onClick={() => update({ countInBar: option.value })}
                          className={`px-2.5 py-1 text-xs font-medium transition ${
                            active
                              ? 'bg-primary text-primary-foreground'
                              : 'text-muted-foreground hover:text-white'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </fieldset>
                </div>

                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {chordCycle.countInBar
                    ? '起播與每次切換調性前插入 1 小節預備拍，方便換把位與準備新調。'
                    : '起播直接進入第 1 調，切換調性時無縫銜接不留緩衝。'}
                </p>
              </div>

              {/* Live sequence preview */}
              <div className="rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                <span className="mr-1.5 text-foreground-subtle">順序預覽</span>
                <span className="font-medium text-foreground">
                  {previewChords.join(' → ')}
                  {chordCycle.movement !== 'random' ? ' …' : ''}
                </span>
              </div>
            </div>
          </CollapsiblePanel>
        </div>
      </div>
    </BottomSheet>
  );
}
