import { Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { TimeUnit } from '../types/metronome';

export interface NumberStepperProps {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unitSuffix?: string;
  unitToggle?: {
    unit: TimeUnit;
    onChange: (unit: TimeUnit) => void;
  };
  onChange: (value: number) => void;
}

export function NumberStepper({
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  unitSuffix,
  unitToggle,
  onChange,
}: NumberStepperProps) {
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
    <div className="flex flex-col gap-1.5 rounded-xl border border-border-subtle bg-card px-3.5 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground">{label}</span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={value <= min}
            onClick={() => onChange(Math.max(min, value - step))}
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
            onClick={() => onChange(Math.min(max, value + step))}
            aria-label={`增加${label}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-elevated text-foreground-secondary transition hover:border-border-strong active:scale-90 disabled:opacity-30"
          >
            <Plus className="h-4 w-4" />
          </button>

          {unitToggle ? (
            <fieldset
              aria-label={`${label}單位`}
              className="ml-1 flex overflow-hidden rounded-lg border border-border bg-background"
            >
              {(['sec', 'min'] as TimeUnit[]).map((u) => {
                const active = unitToggle.unit === u;
                return (
                  <button
                    key={u}
                    type="button"
                    onClick={() => unitToggle.onChange(u)}
                    className={`px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-white'
                    }`}
                  >
                    {u === 'sec' ? '秒' : '分'}
                  </button>
                );
              })}
            </fieldset>
          ) : unitSuffix ? (
            <span className="ml-1 min-w-[2.25rem] text-xs text-muted-foreground">{unitSuffix}</span>
          ) : null}
        </div>
      </div>

      {hint && <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  );
}
