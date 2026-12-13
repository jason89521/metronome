import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { TimerMode, TimerSettings } from '../types/metronome';
import { BottomSheet } from './BottomSheet';

interface TimerSheetProps {
  open: boolean;
  timer: TimerSettings;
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
    <div className="flex items-center justify-between gap-2 rounded-xl border border-[#424242] bg-[#2a2a2a] px-3.5 py-3">
      <span className="text-sm font-medium text-[#e5e5e5]">{label}</span>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label={`減少${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#4c4c4c] bg-[#343434] text-[#d6d6d6] transition hover:border-[#6a6a6a] active:scale-90 disabled:opacity-30"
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
          className="h-8 w-14 rounded-lg border border-[#4c4c4c] bg-[#1b1b1b] text-center text-sm font-medium tabular-nums text-[#a6ff1a] outline-none focus:border-[#a6ff1a]"
        />

        <button
          type="button"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          aria-label={`增加${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#4c4c4c] bg-[#343434] text-[#d6d6d6] transition hover:border-[#6a6a6a] active:scale-90 disabled:opacity-30"
        >
          <Plus className="h-4 w-4" />
        </button>

        <span className="ml-1 min-w-[2.25rem] text-xs text-[#9e9e9e]">{unitSuffix}</span>
      </div>
    </div>
  );
}

function formatDurationSummary(minutes: number, seconds: number): string {
  if (minutes === 0) return `${seconds} 秒`;
  if (seconds === 0) return `${minutes} 分鐘`;
  return `${minutes} 分 ${seconds} 秒`;
}

export function TimerSheet({ open, timer, onChangeTimer, onClose }: TimerSheetProps) {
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
          className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#454545] bg-[#1b1b1b] p-1"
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
                    ? 'bg-[#a6ff1a] text-[#1b1b1b] shadow-sm'
                    : 'text-[#bdbdbd] hover:text-white'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {timer.mode === 'off' && (
          <div className="rounded-xl border border-dashed border-[#444444] bg-[#1f1f1f]/70 px-4 py-6 text-center">
            <p className="text-sm text-[#cfcfcf]">目前未啟用計時結束</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#8a8a8a]">
              可設定播放指定「小節數」或「時間（分／秒）」後自動停止，並可與練習模式同時搭配使用。
            </p>
          </div>
        )}

        {timer.mode === 'bars' && (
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
                        ? 'border-[#a6ff1a] bg-[#a6ff1a]/15 text-[#a6ff1a]'
                        : 'border-[#444444] bg-[#2a2a2a] text-[#bdbdbd] hover:border-[#666666] hover:text-white'
                    }`}
                  >
                    {bars} 小節
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-[#3d3d3d] bg-[#1f1f1f] px-3.5 py-2.5 text-xs leading-relaxed text-[#9e9e9e]">
              播放滿 <span className="text-[#a6ff1a]">{timer.bars} 小節</span> 後自動停止播放。
            </div>
          </div>
        )}

        {timer.mode === 'time' && (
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
                        ? 'border-[#a6ff1a] bg-[#a6ff1a]/15 text-[#a6ff1a]'
                        : 'border-[#444444] bg-[#2a2a2a] text-[#bdbdbd] hover:border-[#666666] hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-[#3d3d3d] bg-[#1f1f1f] px-3.5 py-2.5 text-xs leading-relaxed text-[#9e9e9e]">
              倒數{' '}
              <span className="text-[#a6ff1a]">
                {formatDurationSummary(timer.minutes, timer.seconds)}
              </span>{' '}
              歸零後，待當下小節完整播完即自動停止（若於休息中歸零則直接結束）。
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
