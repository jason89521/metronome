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
  ChordQuality,
  ChordTrainerConfig,
  KeyDirection,
  KeyMovement,
} from '../types/metronome';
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

interface ChordTrainerPanelProps {
  chord: ChordTrainerConfig;
  onChangeChord: (patch: Partial<ChordTrainerConfig>) => void;
}

function getPreviewSequence(settings: ChordTrainerConfig): string[] {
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

export function ChordTrainerPanel({ chord, onChangeChord }: ChordTrainerPanelProps) {
  const previewChords = getPreviewSequence(chord);
  const integerBars = chord.barsPerChord === 0.5 ? 1 : Math.round(chord.barsPerChord);

  return (
    <div className="flex flex-col gap-3">
      {/* Template */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">進行模板</span>
        <div className="grid grid-cols-2 gap-1.5">
          {CHORD_TEMPLATE_OPTIONS.map((opt) => {
            const active = chord.template === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeChord({ template: opt.id })}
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
                <span className="mt-0.5 text-[11px] text-muted-foreground">{opt.example}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Key & Movement Settings Card */}
      <div className="rounded-xl border border-border-subtle bg-card">
        {/* Chord Type (only for single template) */}
        <CollapsiblePanel open={chord.template === 'single'}>
          <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-3.5 py-2.5">
            <span className="text-sm font-medium text-foreground">和弦類型</span>
            <Select
              items={CHORD_QUALITY_SELECT_ITEMS}
              value={chord.quality === '' ? NONE_QUALITY_VALUE : chord.quality}
              onValueChange={(val) => {
                if (val !== null) {
                  onChangeChord({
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
            {chord.template === 'ii-V' && (
              <span className="text-xs text-muted-foreground">（大調主音）</span>
            )}
          </div>
          <Select
            items={START_KEY_SELECT_ITEMS}
            value={String(chord.startKeyIndex)}
            onValueChange={(val) => {
              if (val !== null) {
                onChangeChord({ startKeyIndex: Number(val) });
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
            value={chord.movement}
            onValueChange={(val) => {
              if (val !== null) {
                onChangeChord({ movement: val as KeyMovement });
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
        <CollapsiblePanel open={chord.movement !== 'random'}>
          <div className="flex items-center justify-between gap-3 border-t border-border-subtle px-3.5 py-2.5">
            <span className="text-sm font-medium text-foreground">方向</span>
            <Select
              items={KEY_DIRECTION_SELECT_ITEMS}
              value={chord.direction}
              onValueChange={(val) => {
                if (val !== null) {
                  onChangeChord({ direction: val as KeyDirection });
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
                  const active = chord.autoAdvanceMovement === option.value;
                  return (
                    <button
                      key={option.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeChord({ autoAdvanceMovement: option.value })}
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
              {chord.autoAdvanceMovement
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
              disabled={chord.barsPerChord === 0.5}
              onClick={() => {
                if (chord.barsPerChord <= 1) {
                  onChangeChord({ barsPerChord: 0.5 });
                } else {
                  onChangeChord({ barsPerChord: Math.max(1, integerBars - 1) });
                }
              }}
              aria-label="減少每和弦長度"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-elevated text-foreground-secondary transition hover:border-border-strong active:scale-90 disabled:opacity-30"
            >
              <Minus className="h-4 w-4" />
            </button>

            <span className="min-w-[3.75rem] text-center text-sm font-medium tabular-nums text-primary">
              {chord.barsPerChord === 0.5 ? '半小節' : `${integerBars} 小節`}
            </span>

            <button
              type="button"
              disabled={chord.barsPerChord >= 16}
              onClick={() => {
                if (chord.barsPerChord === 0.5) {
                  onChangeChord({ barsPerChord: 1 });
                } else {
                  onChangeChord({ barsPerChord: Math.min(16, integerBars + 1) });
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
            const active = chord.barsPerChord === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChangeChord({ barsPerChord: preset.value })}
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
              const active = chord.countInBar === option.value;
              return (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeChord({ countInBar: option.value })}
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
          {chord.countInBar
            ? '起播與每次切換調性前插入 1 小節預備拍，方便換把位與準備新調。'
            : '起播直接進入第 1 調，切換調性時無縫銜接不留緩衝。'}
        </p>
      </div>

      {/* Live sequence preview */}
      <div className="rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
        <span className="mr-1.5 text-foreground-subtle">順序預覽</span>
        <span className="font-medium text-foreground">
          {previewChords.join(' → ')}
          {chord.movement !== 'random' ? ' …' : ''}
        </span>
      </div>
    </div>
  );
}
