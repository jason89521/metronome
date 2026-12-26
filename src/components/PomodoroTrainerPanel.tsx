import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import {
  POMODORO_LABEL_MAX_LENGTH,
  POMODORO_MAX_ITEMS,
  POMODORO_MAX_ROUNDS,
  POMODORO_MIN_ITEMS,
  type PomodoroTrainerConfig,
  type TimeUnit,
} from '../types/metronome';
import { CollapsiblePanel } from './CollapsiblePanel';
import { NumberStepper } from './NumberStepper';

interface PomodoroTrainerPanelProps {
  pomodoro: PomodoroTrainerConfig;
  onChangePomodoro: (patch: Partial<PomodoroTrainerConfig>) => void;
}

function formatDurationLabel(duration: number, unit: TimeUnit): string {
  return `${duration} ${unit === 'min' ? '分鐘' : '秒'}`;
}

export function PomodoroTrainerPanel({ pomodoro, onChangePomodoro }: PomodoroTrainerPanelProps) {
  const canAdd = pomodoro.labels.length < POMODORO_MAX_ITEMS;
  const canDelete = pomodoro.labels.length > POMODORO_MIN_ITEMS;

  const handleLabelChange = (index: number, value: string) => {
    const nextLabels = [...pomodoro.labels];
    nextLabels[index] = value.slice(0, POMODORO_LABEL_MAX_LENGTH);
    onChangePomodoro({ labels: nextLabels });
  };

  const handleAddLabel = () => {
    if (!canAdd) return;
    onChangePomodoro({ labels: [...pomodoro.labels, ''] });
  };

  const handleMoveLabel = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= pomodoro.labels.length) return;
    const nextLabels = [...pomodoro.labels];
    const [moved] = nextLabels.splice(index, 1);
    nextLabels.splice(target, 0, moved);
    onChangePomodoro({ labels: nextLabels });
  };

  const handleDeleteLabel = (index: number) => {
    if (!canDelete) return;
    const nextLabels = pomodoro.labels.filter((_, i) => i !== index);
    onChangePomodoro({ labels: nextLabels });
  };

  return (
    <div className="flex flex-col gap-2.5">
      <NumberStepper
        label="每段練習"
        value={pomodoro.practiceDuration}
        min={1}
        max={999}
        unitToggle={{
          unit: pomodoro.practiceUnit,
          onChange: (practiceUnit) => onChangePomodoro({ practiceUnit }),
        }}
        onChange={(practiceDuration) => onChangePomodoro({ practiceDuration })}
      />

      <NumberStepper
        label="休息時間"
        hint="設為 0 則不休息無縫切換下一段；休息結束前 1 小節會提前亮燈並發聲作為預備拍。"
        value={pomodoro.restDuration}
        min={0}
        max={999}
        unitToggle={{
          unit: pomodoro.restUnit,
          onChange: (restUnit) => onChangePomodoro({ restUnit }),
        }}
        onChange={(restDuration) => onChangePomodoro({ restDuration })}
      />

      <div className="flex flex-col gap-1.5 rounded-xl border border-border-subtle bg-card px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-foreground">循環方式</span>

          <fieldset
            aria-label="循環方式"
            className="flex overflow-hidden rounded-lg border border-border bg-background"
          >
            {[
              { value: false, label: '固定輪數' },
              { value: true, label: '無限循環' },
            ].map((option) => {
              const active = pomodoro.infinite === option.value;
              return (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangePomodoro({ infinite: option.value })}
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
          {pomodoro.infinite
            ? '依序循環播放全部標籤段落，直到手動停止。'
            : '以整份標籤清單為 1 輪，最後一輪的最後一段播完自動停止。'}
        </p>
      </div>

      <CollapsiblePanel open={!pomodoro.infinite}>
        <NumberStepper
          label="重複輪數"
          value={pomodoro.rounds}
          min={1}
          max={POMODORO_MAX_ROUNDS}
          unitSuffix="輪"
          onChange={(rounds) => onChangePomodoro({ rounds })}
        />
      </CollapsiblePanel>

      {/* Practice segment labels */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-border-subtle bg-card px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-medium text-foreground">練習標籤</span>
            <span className="text-xs tabular-nums text-muted-foreground">
              {pomodoro.labels.length} / {POMODORO_MAX_ITEMS}
            </span>
          </div>

          <button
            type="button"
            disabled={!canAdd}
            onClick={handleAddLabel}
            className="flex items-center gap-1 rounded-lg border border-border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-foreground-secondary transition hover:border-primary hover:text-primary active:scale-95 disabled:opacity-35"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>新增</span>
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          {pomodoro.labels.map((label, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: segment slots are ordered string entries
              key={index}
              className="flex items-center gap-1.5"
            >
              <span className="flex h-8 w-6 shrink-0 items-center justify-center text-xs font-medium tabular-nums text-muted-foreground">
                {index + 1}
              </span>

              <input
                type="text"
                maxLength={POMODORO_LABEL_MAX_LENGTH}
                value={label}
                placeholder={`第 ${index + 1} 段`}
                aria-label={`第 ${index + 1} 段標籤名稱`}
                onChange={(e) => handleLabelChange(index, e.target.value)}
                className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 text-sm text-foreground placeholder:text-foreground-subtle outline-none focus:border-primary"
              />

              <button
                type="button"
                disabled={index === 0}
                onClick={() => handleMoveLabel(index, -1)}
                aria-label={`將第 ${index + 1} 段上移`}
                className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-elevated text-foreground-secondary transition hover:border-border-strong hover:text-white active:scale-90 disabled:opacity-30"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                disabled={index === pomodoro.labels.length - 1}
                onClick={() => handleMoveLabel(index, 1)}
                aria-label={`將第 ${index + 1} 段下移`}
                className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-elevated text-foreground-secondary transition hover:border-border-strong hover:text-white active:scale-90 disabled:opacity-30"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                disabled={!canDelete}
                onClick={() => handleDeleteLabel(index)}
                aria-label={`刪除第 ${index + 1} 段`}
                className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-elevated text-foreground-secondary transition hover:border-destructive/60 hover:text-destructive active:scale-90 disabled:opacity-30"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          標籤可留空，播放時將自動顯示「第 N 段」。
        </p>
      </div>

      <div className="rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
        <p>
          共 <span className="text-foreground">{pomodoro.labels.length} 段</span>
          {pomodoro.infinite ? (
            <>
              （<span className="text-primary">無限循環</span>）
            </>
          ) : (
            <>
              {' '}
              × <span className="text-primary">{pomodoro.rounds} 輪</span>
            </>
          )}
          ，每段練{' '}
          <span className="text-foreground">
            {formatDurationLabel(pomodoro.practiceDuration, pomodoro.practiceUnit)}
          </span>
          {pomodoro.restDuration > 0 ? (
            <>
              → 休息{' '}
              <span className="text-foreground">
                {formatDurationLabel(pomodoro.restDuration, pomodoro.restUnit)}
              </span>
              （含 1 小節預備拍）
            </>
          ) : (
            <> → 不休息無縫切換</>
          )}
          {pomodoro.infinite ? '。' : '，最後一段播完自動停止。'}
        </p>
        <p className="mt-1 text-[11px] text-foreground-subtle">
          啟用番茄鐘時將自動關閉「計時」功能。
        </p>
      </div>
    </div>
  );
}
