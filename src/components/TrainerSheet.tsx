import { Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  MAX_BPM,
  MIN_BPM,
  type TimeUnit,
  type TrainerMode,
  type TrainerSettings,
} from '../types/metronome';
import { BottomSheet } from './BottomSheet';
import { ChordTrainerPanel } from './ChordTrainerPanel';
import { CollapsiblePanel } from './CollapsiblePanel';

interface TrainerSheetProps {
  open: boolean;
  trainer: TrainerSettings;
  onChangeTrainer: (next: TrainerSettings) => void;
  onClose: () => void;
}

const MODE_OPTIONS: { id: TrainerMode; label: string }[] = [
  { id: 'off', label: '關閉' },
  { id: 'tempo', label: '自動加速' },
  { id: 'mute', label: '間隔靜音' },
  { id: 'chord', label: '轉調' },
];

interface NumberStepperProps {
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

function NumberStepper({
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

function formatDurationLabel(duration: number, unit: TimeUnit): string {
  return `${duration} ${unit === 'min' ? '分鐘' : '秒'}`;
}

export function TrainerSheet({ open, trainer, onChangeTrainer, onClose }: TrainerSheetProps) {
  const setMode = (mode: TrainerMode) => {
    onChangeTrainer({ ...trainer, mode });
  };

  const updateTempo = (patch: Partial<TrainerSettings['tempo']>) => {
    onChangeTrainer({
      ...trainer,
      tempo: { ...trainer.tempo, ...patch },
    });
  };

  const updateMute = (patch: Partial<TrainerSettings['mute']>) => {
    onChangeTrainer({
      ...trainer,
      mute: { ...trainer.mute, ...patch },
    });
  };

  const updateChord = (patch: Partial<TrainerSettings['chord']>) => {
    onChangeTrainer({
      ...trainer,
      chord: { ...trainer.chord, ...patch },
    });
  };

  return (
    <BottomSheet open={open} title="練習模式" onClose={onClose}>
      <div className="flex flex-col gap-4">
        {/* 4-way mutually exclusive mode selector */}
        <div
          role="tablist"
          aria-label="練習模式選擇"
          className="grid grid-cols-4 gap-1 rounded-xl border border-border-subtle bg-background p-1"
        >
          {MODE_OPTIONS.map((option) => {
            const active = trainer.mode === option.id;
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
          <CollapsiblePanel open={trainer.mode === 'off'}>
            <div className="rounded-xl border border-dashed border-border-subtle bg-background/70 px-4 py-6 text-center">
              <p className="text-sm text-foreground-secondary">目前未啟用練習模式</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                可於上方選擇「自動加速」漸進提速、「間隔靜音」訓練內在節奏感，或「轉調」練習 12
                調和弦循環。
              </p>
            </div>
          </CollapsiblePanel>

          <CollapsiblePanel open={trainer.mode === 'tempo'}>
            <div className="flex flex-col gap-2.5">
              <NumberStepper
                label="練習時間"
                value={trainer.tempo.practiceDuration}
                min={1}
                max={999}
                unitToggle={{
                  unit: trainer.tempo.practiceUnit,
                  onChange: (practiceUnit) => updateTempo({ practiceUnit }),
                }}
                onChange={(practiceDuration) => updateTempo({ practiceDuration })}
              />

              <NumberStepper
                label="休息時間"
                hint="設為 0 則不休息直接加速；休息結束前 1 小節會提前亮燈並發聲作為預備拍。"
                value={trainer.tempo.restDuration}
                min={0}
                max={999}
                unitToggle={{
                  unit: trainer.tempo.restUnit,
                  onChange: (restUnit) => updateTempo({ restUnit }),
                }}
                onChange={(restDuration) => updateTempo({ restDuration })}
              />

              <NumberStepper
                label="每次增加"
                value={trainer.tempo.bpmStep}
                min={1}
                max={50}
                unitSuffix="BPM"
                onChange={(bpmStep) => updateTempo({ bpmStep })}
              />

              <NumberStepper
                label="目標上限"
                value={trainer.tempo.targetBpm}
                min={MIN_BPM}
                max={MAX_BPM}
                step={5}
                unitSuffix="BPM"
                onChange={(targetBpm) => updateTempo({ targetBpm })}
              />

              <div className="flex flex-col gap-1.5 rounded-xl border border-border-subtle bg-card px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">達標後</span>

                  <fieldset
                    aria-label="達標後行為"
                    className="flex overflow-hidden rounded-lg border border-border bg-background"
                  >
                    {[
                      { value: true, label: '練完停止' },
                      { value: false, label: '持續播放' },
                    ].map((option) => {
                      const active = trainer.tempo.stopAtTarget === option.value;
                      return (
                        <button
                          key={option.label}
                          type="button"
                          aria-pressed={active}
                          onClick={() => updateTempo({ stopAtTarget: option.value })}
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
                  {trainer.tempo.stopAtTarget
                    ? '到達目標速度後仍會計時一輪練習時間，小節結束後自動停止。'
                    : '到達目標速度後不再計時，維持該速度持續播放。'}
                </p>
              </div>

              <div className="rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                {trainer.tempo.restDuration > 0 ? (
                  <>
                    每練{' '}
                    <span className="text-foreground">
                      {formatDurationLabel(
                        trainer.tempo.practiceDuration,
                        trainer.tempo.practiceUnit,
                      )}
                    </span>
                    （待當下小節結束）→ 休息{' '}
                    <span className="text-foreground">
                      {formatDurationLabel(trainer.tempo.restDuration, trainer.tempo.restUnit)}
                    </span>
                    （含 1 小節預備拍）→{' '}
                    <span className="text-primary">+{trainer.tempo.bpmStep} BPM</span>，達{' '}
                    <span className="text-foreground">{trainer.tempo.targetBpm} BPM</span>{' '}
                    {trainer.tempo.stopAtTarget ? '後再練一輪即自動停止。' : '後維持播放。'}
                  </>
                ) : (
                  <>
                    每練{' '}
                    <span className="text-foreground">
                      {formatDurationLabel(
                        trainer.tempo.practiceDuration,
                        trainer.tempo.practiceUnit,
                      )}
                    </span>
                    （待當下小節結束）→ 不休息直接{' '}
                    <span className="text-primary">+{trainer.tempo.bpmStep} BPM</span>，達{' '}
                    <span className="text-foreground">{trainer.tempo.targetBpm} BPM</span>{' '}
                    {trainer.tempo.stopAtTarget ? '後再練一輪即自動停止。' : '後維持播放。'}
                  </>
                )}
              </div>
            </div>
          </CollapsiblePanel>

          <CollapsiblePanel open={trainer.mode === 'mute'}>
            <div className="flex flex-col gap-2.5">
              <NumberStepper
                label="發聲小節數"
                value={trainer.mute.playBars}
                min={1}
                max={64}
                unitSuffix="小節"
                onChange={(playBars) => updateMute({ playBars })}
              />

              <NumberStepper
                label="靜音小節數"
                value={trainer.mute.muteBars}
                min={1}
                max={64}
                unitSuffix="小節"
                onChange={(muteBars) => updateMute({ muteBars })}
              />

              <div className="rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                每播放 <span className="text-foreground">{trainer.mute.playBars} 小節</span>{' '}
                後，靜音 <span className="text-primary">{trainer.mute.muteBars} 小節</span>
                （靜音期間拍點燈號完全熄滅）並循環進行。
              </div>
            </div>
          </CollapsiblePanel>

          <CollapsiblePanel open={trainer.mode === 'chord'}>
            <ChordTrainerPanel chord={trainer.chord} onChangeChord={updateChord} />
          </CollapsiblePanel>
        </div>
      </div>
    </BottomSheet>
  );
}
