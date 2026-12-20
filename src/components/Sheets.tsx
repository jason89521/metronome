import { Check, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { UpdateCheckStatus } from '../hooks/usePwaUpdate';
import {
  type BeatUnit,
  MAX_BPM,
  MIN_BPM,
  SOUND_OPTIONS,
  type SoundProfile,
  SUBDIVISION_OPTIONS,
  type Subdivision,
} from '../types/metronome';
import { BottomSheet } from './BottomSheet';
import { SubdivisionIcon } from './SubdivisionIcon';

/* ---------------- BPM Quick Adjust Sheet ---------------- */

interface BpmSheetProps {
  open: boolean;
  bpm: number;
  onChangeBpm: (bpm: number) => void;
  onClose: () => void;
}

const BPM_PRESETS = [60, 80, 100, 120, 140, 160];

export function BpmSheet({ open, bpm, onChangeBpm, onClose }: BpmSheetProps) {
  const [inputVal, setInputVal] = useState(String(bpm));

  useEffect(() => {
    if (open) {
      setInputVal(String(bpm));
    }
  }, [bpm, open]);

  const commitInput = () => {
    const parsed = Number.parseInt(inputVal, 10);
    if (Number.isFinite(parsed)) {
      const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, parsed));
      onChangeBpm(clamped);
      setInputVal(String(clamped));
    } else {
      setInputVal(String(bpm));
    }
  };

  return (
    <BottomSheet open={open} title="快速調整 BPM" onClose={onClose}>
      <div className="flex flex-col gap-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            commitInput();
            onClose();
          }}
          className="flex items-center justify-center gap-3"
        >
          <input
            type="number"
            inputMode="numeric"
            min={MIN_BPM}
            max={MAX_BPM}
            value={inputVal}
            onChange={(e) => {
              setInputVal(e.target.value);
              const n = Number.parseInt(e.target.value, 10);
              if (Number.isFinite(n) && n >= MIN_BPM && n <= MAX_BPM) {
                onChangeBpm(n);
              }
            }}
            onBlur={commitInput}
            aria-label="輸入 BPM 數值"
            className="w-32 rounded-xl border border-border bg-background px-4 py-2.5 text-center text-4xl font-light tabular-nums text-primary outline-none focus:border-primary"
          />
          <span className="text-sm tracking-widest text-muted-foreground">BPM</span>
        </form>

        <div className="flex flex-col gap-2">
          <input
            type="range"
            min={MIN_BPM}
            max={MAX_BPM}
            value={bpm}
            onChange={(e) => onChangeBpm(Number(e.target.value))}
            aria-label="BPM 滑桿"
            className="lime-slider w-full"
          />
          <div className="flex justify-between text-xs tabular-nums text-muted-foreground">
            <span>{MIN_BPM}</span>
            <span>{MAX_BPM}</span>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs text-muted-foreground">常用速度</p>
          <div className="grid grid-cols-3 gap-2">
            {BPM_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeBpm(preset)}
                className={`rounded-lg border py-2.5 text-sm font-medium tabular-nums transition active:scale-95 ${
                  bpm === preset
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-border-subtle bg-secondary text-foreground-secondary hover:border-border-strong'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}

/* ---------------- Time Signature Sheet ---------------- */

interface TimeSignatureSheetProps {
  open: boolean;
  beatsPerBar: number;
  beatUnit: BeatUnit;
  onChangeTimeSignature: (beatsPerBar: number, beatUnit: BeatUnit) => void;
  onClose: () => void;
}

const TIME_SIG_PRESETS: { beats: number; unit: BeatUnit }[] = [
  { beats: 2, unit: 4 },
  { beats: 3, unit: 4 },
  { beats: 4, unit: 4 },
  { beats: 5, unit: 4 },
  { beats: 6, unit: 8 },
  { beats: 7, unit: 8 },
];

const BEAT_UNITS: BeatUnit[] = [2, 4, 8];

export function TimeSignatureSheet({
  open,
  beatsPerBar,
  beatUnit,
  onChangeTimeSignature,
  onClose,
}: TimeSignatureSheetProps) {
  return (
    <BottomSheet open={open} title="拍號 Time Signature" onClose={onClose}>
      <div className="flex flex-col gap-5">
        <div>
          <p className="mb-2 text-xs text-muted-foreground">常用拍號</p>
          <div className="grid grid-cols-3 gap-2">
            {TIME_SIG_PRESETS.map((preset) => {
              const active = preset.beats === beatsPerBar && preset.unit === beatUnit;
              return (
                <button
                  key={`${preset.beats}/${preset.unit}`}
                  type="button"
                  onClick={() => onChangeTimeSignature(preset.beats, preset.unit)}
                  className={`rounded-lg border py-2.5 text-base font-light tracking-wider transition active:scale-95 ${
                    active
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border-subtle bg-secondary text-foreground-secondary hover:border-border-strong'
                  }`}
                >
                  {preset.beats}/{preset.unit}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs text-muted-foreground">每小節拍數（分子 1–12）</p>
          <div className="grid grid-cols-6 gap-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => {
              const active = num === beatsPerBar;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => onChangeTimeSignature(num, beatUnit)}
                  className={`rounded-lg border py-2.5 text-sm font-medium tabular-nums transition active:scale-95 ${
                    active
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border-subtle bg-secondary text-foreground-secondary hover:border-border-strong'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs text-muted-foreground">拍值（分母）</p>
          <div className="grid grid-cols-3 gap-2">
            {BEAT_UNITS.map((unit) => {
              const active = unit === beatUnit;
              return (
                <button
                  key={unit}
                  type="button"
                  onClick={() => onChangeTimeSignature(beatsPerBar, unit)}
                  className={`rounded-lg border py-2.5 text-sm font-medium tabular-nums transition active:scale-95 ${
                    active
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border-subtle bg-secondary text-foreground-secondary hover:border-border-strong'
                  }`}
                >
                  {unit}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}

/* ---------------- Subdivision Sheet ---------------- */

interface SubdivisionSheetProps {
  open: boolean;
  subdivision: Subdivision;
  onChangeSubdivision: (subdivision: Subdivision) => void;
  onClose: () => void;
}

export function SubdivisionSheet({
  open,
  subdivision,
  onChangeSubdivision,
  onClose,
}: SubdivisionSheetProps) {
  return (
    <BottomSheet open={open} title="切分 Subdivision" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2.5">
        {SUBDIVISION_OPTIONS.map((option) => {
          const active = option.value === subdivision;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onChangeSubdivision(option.value);
                onClose();
              }}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border px-3 py-4 transition active:scale-95 ${
                active
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border-subtle bg-secondary text-foreground-secondary hover:border-border-strong'
              }`}
            >
              <SubdivisionIcon subdivision={option.value} className="h-9 w-12" />
              <span className="text-xs text-center opacity-90">{option.label}</span>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}

/* ---------------- Settings Sheet ---------------- */

interface SettingsSheetProps {
  open: boolean;
  soundProfile: SoundProfile;
  appVersion: string;
  needRefresh: boolean;
  updateCheckStatus: UpdateCheckStatus;
  isUpdating: boolean;
  onSelectSound: (profile: SoundProfile) => void;
  onCheckUpdate: () => void;
  onApplyUpdate: () => void;
  onClose: () => void;
}

function getUpdateStatusLabel(status: UpdateCheckStatus, needRefresh: boolean): string {
  if (needRefresh || status === 'update-available') {
    return '有新版本可用，點擊即可套用';
  }
  switch (status) {
    case 'checking':
      return '正在檢查更新…';
    case 'up-to-date':
      return '已是最新版本';
    case 'offline':
      return '目前離線，無法檢查更新';
    case 'unsupported':
      return '目前環境未啟用離線更新';
    case 'error':
      return '檢查失敗，請稍後再試';
    default:
      return '切回前景時會自動檢查更新';
  }
}

export function SettingsSheet({
  open,
  soundProfile,
  appVersion,
  needRefresh,
  updateCheckStatus,
  isUpdating,
  onSelectSound,
  onCheckUpdate,
  onApplyUpdate,
  onClose,
}: SettingsSheetProps) {
  const isChecking = updateCheckStatus === 'checking';
  const statusLabel = getUpdateStatusLabel(updateCheckStatus, needRefresh);

  return (
    <BottomSheet open={open} title="音色與設定" onClose={onClose}>
      <div className="flex flex-col gap-5">
        <div>
          <p className="mb-2.5 text-xs text-muted-foreground">節拍音色（點擊可即時試聽）</p>
          <div className="flex flex-col gap-2">
            {SOUND_OPTIONS.map((option) => {
              const active = option.id === soundProfile;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onSelectSound(option.id)}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition active:scale-[0.98] ${
                    active
                      ? 'border-primary bg-primary/12 text-white'
                      : 'border-border-subtle bg-secondary text-foreground-secondary hover:border-border-strong'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium">{option.label}</div>
                    <div className="text-xs text-muted-foreground">{option.description}</div>
                  </div>
                  {active && <Check className="h-5 w-5 shrink-0 text-primary" />}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2.5 text-xs text-muted-foreground">版本與更新</p>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-secondary px-4 py-3">
            <div className="min-w-0">
              <div className="text-sm font-medium tabular-nums text-foreground">v{appVersion}</div>
              <div
                aria-live="polite"
                className={`mt-0.5 text-xs ${needRefresh ? 'text-primary' : 'text-muted-foreground'}`}
              >
                {statusLabel}
              </div>
            </div>

            {needRefresh ? (
              <button
                type="button"
                disabled={isUpdating}
                onClick={onApplyUpdate}
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition active:scale-95 hover:bg-primary-hover disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`}
                  strokeWidth={2}
                />
                <span>{isUpdating ? '更新中…' : '立即更新'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isChecking}
                onClick={onCheckUpdate}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground-secondary transition active:scale-95 hover:border-primary hover:text-primary disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`}
                  strokeWidth={1.8}
                />
                <span>{isChecking ? '檢查中…' : '檢查更新'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-background px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <p>• 播放時會自動保持螢幕常亮，避免練習中途鎖屏。</p>
          <p>• 已支援 PWA 離線使用，可加入手機主畫面獨立開啟。</p>
        </div>
      </div>
    </BottomSheet>
  );
}
