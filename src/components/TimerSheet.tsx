import { Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { TimerMode, TimerSettings } from '../types/metronome';
import { BottomSheet } from './BottomSheet';
import { CollapsiblePanel } from './CollapsiblePanel';

interface TimerSheetProps {
  open: boolean;
  timer: TimerSettings;
  isPomodoroActive?: boolean;
  onChangeTimer: (next: TimerSettings) => void;
  onClose: () => void;
}

const MODE_OPTIONS: { id: TimerMode; label: string }[] = [
  { id: 'off', label: '關閉' },
  { id: 'bars', label: '小節數' },
  { id: 'time', label: '時間' },
];

const BAR_PRESETS = [4, 8, 16, 32, 64];

const TIME_PRESETS: { label: string; minutes: number; seconds: number }[] = [
  { label: '30 秒', minutes: 0, seconds: 30 },
  { label: '1 分', minutes: 1, seconds: 0 },
  { label: '3 分', minutes: 3, seconds: 0 },
  { label: '5 分', minutes: 5, seconds: 0 },
  { label: '10 分', minutes: 10, seconds: 0 },
];

interface StepperRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  unitSuffix: string;
  onChange: (value: number) => void;
}

function StepperRow({ label, value, min, max, unitSuffix, onChange }: StepperRowProps) {
  const [inputVal, setInputVal] = useState(String(value));

  useEffect(() => {
    setInputVal(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number.parseInt(inputVal, 10);
    if (Number.isFinite(parsed)) {
      const clamped = Math.min(max, Math.max(min, parsed));
      onChange(clamped);
      setInputVal(String(clamped));
    } else {
      setInputVal(String(value));
    }
  };

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-card px-3.5 py-3">
      <span className="text-sm font-medium text-foreground">{label}</span>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label={`減少${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-elevated text-foreground-secondary transition hover:border-border-strong active:scale-90 disabled:opacity-30"
        >
          <Minus className="h-4 w-4" />
        </button>

        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={inputVal}
          aria-label={label}
          onChange={(e) => {
            setInputVal(e.target.value);
            const parsed = Number.parseInt(e.target.value, 10);
            if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
              onChange(parsed);
            }
          }}
          onBlur={commit}
          className="h-8 w-14 rounded-lg border border-border bg-background text-center text-sm font-medium tabular-nums text-primary outline-none focus:border-primary"
        />

        <button
          type="button"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          aria-label={`增加${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-elevated text-foreground-secondary transition hover:border-border-strong active:scale-90 disabled:opacity-30"
        >
          <Plus className="h-4 w-4" />
        </button>

        <span className="ml-1 min-w-[2.25rem] text-xs text-muted-foreground">{unitSuffix}</span>
      </div>
    </div>
  );
}

function formatDurationSummary(minutes: number, seconds: number): string {
  if (minutes === 0) return `${seconds} 秒`;
  if (seconds === 0) return `${minutes} 分鐘`;
  return `${minutes} 分 ${seconds} 秒`;
}

export function TimerSheet({
  open,
  timer,
  isPomodoroActive = false,
  onChangeTimer,
  onClose,
}: TimerSheetProps) {
  const setMode = (mode: TimerMode) => {
    onChangeTimer({ ...timer, mode });
  };

  const handleMinutesChange = (minutes: number) => {
    const nextSeconds = minutes === 0 && timer.seconds === 0 ? 1 : timer.seconds;
    onChangeTimer({ ...timer, minutes, seconds: nextSeconds });
  };

  const handleSecondsChange = (seconds: number) => {
    const clampedSeconds = timer.minutes === 0 && seconds === 0 ? 1 : seconds;
    onChangeTimer({ ...timer, seconds: clampedSeconds });
  };

  return (
    <BottomSheet open={open} title="計時結束" onClose={onClose}>
      <div className="flex flex-col gap-4">
        {/* 3-way mutually exclusive mode selector */}
        <div
          role="tablist"
          aria-label="計時模式選擇"
          className="grid grid-cols-3 gap-1.5 rounded-xl border border-border-subtle bg-background p-1"
        >
          {MODE_OPTIONS.map((option) => {
            const active = timer.mode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(option.id)}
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
          <CollapsiblePanel open={timer.mode === 'off'}>
            <div className="rounded-xl border border-dashed border-border-subtle bg-background/70 px-4 py-6 text-center">
              <p className="text-sm text-foreground-secondary">目前未啟用計時結束</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                可設定播放指定「小節數」或「時間（分／秒）」後自動停止，並可與練習模式同時搭配使用。
              </p>
              {isPomodoroActive && (
                <p className="mt-2 text-xs text-primary">
                  目前正在使用「番茄鐘」練習模式；啟用計時將自動關閉番茄鐘。
                </p>
              )}
            </div>
          </CollapsiblePanel>

          <CollapsiblePanel open={timer.mode === 'bars'}>
            <div className="flex flex-col gap-3">
              <StepperRow
                label="目標小節數"
                value={timer.bars}
                min={1}
                max={999}
                unitSuffix="小節"
                onChange={(bars) => onChangeTimer({ ...timer, bars })}
              />

              <div className="grid grid-cols-5 gap-1.5">
                {BAR_PRESETS.map((bars) => {
                  const active = timer.bars === bars;
                  return (
                    <button
                      key={bars}
                      type="button"
                      onClick={() => onChangeTimer({ ...timer, bars })}
                      className={`rounded-lg border py-1.5 text-xs font-medium tabular-nums transition active:scale-95 ${
                        active
                          ? 'border-primary bg-primary/15 text-primary'
                          : 'border-border-subtle bg-card text-foreground-secondary hover:border-border-strong hover:text-white'
                      }`}
                    >
                      {bars} 小節
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                播放滿 <span className="text-primary">{timer.bars} 小節</span> 後自動停止播放。
              </div>
            </div>
          </CollapsiblePanel>

          <CollapsiblePanel open={timer.mode === 'time'}>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2.5">
                <StepperRow
                  label="分鐘"
                  value={timer.minutes}
                  min={0}
                  max={99}
                  unitSuffix="分"
                  onChange={handleMinutesChange}
                />

                <StepperRow
                  label="秒數"
                  value={timer.seconds}
                  min={timer.minutes === 0 ? 1 : 0}
                  max={59}
                  unitSuffix="秒"
                  onChange={handleSecondsChange}
                />
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {TIME_PRESETS.map((preset) => {
                  const active =
                    timer.minutes === preset.minutes && timer.seconds === preset.seconds;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        onChangeTimer({
                          ...timer,
                          minutes: preset.minutes,
                          seconds: preset.seconds,
                        })
                      }
                      className={`rounded-lg border py-1.5 text-xs font-medium tabular-nums transition active:scale-95 ${
                        active
                          ? 'border-primary bg-primary/15 text-primary'
                          : 'border-border-subtle bg-card text-foreground-secondary hover:border-border-strong hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                倒數{' '}
                <span className="text-primary">
                  {formatDurationSummary(timer.minutes, timer.seconds)}
                </span>{' '}
                歸零後，待當下小節完整播完即自動停止（若於休息中歸零則直接結束）。
              </div>
            </div>
          </CollapsiblePanel>
        </div>
      </div>
    </BottomSheet>
  );
}
