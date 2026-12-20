import { Check, Pencil, Plus, RefreshCw, RotateCcw, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getMovementShortLabel, getTemplateShortLabel } from '../lib/chordCycle';
import type { BeatAccent, MetronomePreset, SoundProfile, Subdivision } from '../types/metronome';
import { BottomSheet } from './BottomSheet';

interface PresetsSheetProps {
  open: boolean;
  presets: MetronomePreset[];
  activePresetId: string | null;
  isModified: boolean;
  isAtDefault: boolean;
  onSelectPreset: (preset: MetronomePreset) => void;
  onCreatePreset: (name: string) => void;
  onOverwritePreset: (id: string) => void;
  onRenamePreset: (id: string, name: string) => void;
  onDeletePreset: (id: string) => void;
  onResetSettings: () => void;
  onClose: () => void;
}

const SOUND_SHORT_LABEL: Record<SoundProfile, string> = {
  digital: '電子',
  woodblock: '木魚',
  mechanical: '機械',
};

const SUBDIVISION_SHORT_LABEL: Record<Subdivision, string> = {
  1: '四分',
  2: '八分',
  3: '三連音',
  4: '十六分',
};

function MiniAccentDots({ accents }: { accents: BeatAccent[] }) {
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1" aria-hidden="true">
      {accents.map((accent, idx) => {
        const dotClass =
          accent === 'accent'
            ? 'bg-primary shadow-[0_0_4px_rgba(166,255,26,0.5)]'
            : accent === 'normal'
              ? 'bg-primary/45'
              : 'border border-border-strong bg-transparent';
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: beat position is the stable identity
            key={idx}
            className={`h-2 w-2 rounded-full ${dotClass}`}
          />
        );
      })}
    </div>
  );
}

export function PresetsSheet({
  open,
  presets,
  activePresetId,
  isModified,
  isAtDefault,
  onSelectPreset,
  onCreatePreset,
  onOverwritePreset,
  onRenamePreset,
  onDeletePreset,
  onResetSettings,
  onClose,
}: PresetsSheetProps) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [justUpdatedId, setJustUpdatedId] = useState<string | null>(null);

  const editInputRef = useRef<HTMLInputElement | null>(null);
  const updatedTimerRef = useRef<number | null>(null);

  // Reset transient UI state whenever the sheet closes or reopens
  useEffect(() => {
    if (!open) {
      setNewName('');
      setEditingId(null);
      setEditingName('');
      setConfirmDeleteId(null);
      setJustUpdatedId(null);
    }
  }, [open]);

  useEffect(() => {
    if (editingId) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [editingId]);

  useEffect(() => {
    return () => {
      if (updatedTimerRef.current !== null) {
        window.clearTimeout(updatedTimerRef.current);
      }
    };
  }, []);

  const activePreset = presets.find((p) => p.id === activePresetId) ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreatePreset(trimmed);
    setNewName('');
    setConfirmDeleteId(null);
  };

  const handleStartRename = (preset: MetronomePreset) => {
    setEditingId(preset.id);
    setEditingName(preset.name);
    setConfirmDeleteId(null);
  };

  const handleCommitRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    const trimmed = editingName.trim();
    if (trimmed) {
      onRenamePreset(editingId, trimmed);
    }
    setEditingId(null);
    setEditingName('');
  };

  const handleOverwrite = (id: string) => {
    onOverwritePreset(id);
    setConfirmDeleteId(null);
    setJustUpdatedId(id);
    if (updatedTimerRef.current !== null) {
      window.clearTimeout(updatedTimerRef.current);
    }
    updatedTimerRef.current = window.setTimeout(() => {
      setJustUpdatedId(null);
    }, 1200);
  };

  return (
    <BottomSheet open={open} title="預設清單" onClose={onClose}>
      <div className="flex flex-col gap-3.5">
        {/* One-tap update banner when active preset differs from current settings */}
        {activePreset && isModified && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-foreground">
                目前設定與「{activePreset.name}」不同
              </p>
              <p className="text-[11px] text-primary/80">可覆蓋更新此預設，或於下方另存新預設</p>
            </div>
            <button
              type="button"
              onClick={() => handleOverwrite(activePreset.id)}
              className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary-hover active:scale-95"
            >
              覆蓋更新
            </button>
          </div>
        )}

        {/* Save current settings as a new preset */}
        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={40}
            placeholder="輸入名稱以儲存目前設定…"
            aria-label="新預設名稱"
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder-foreground-subtle outline-none transition focus:border-primary"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover active:scale-95 disabled:bg-accent disabled:text-foreground-subtle"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            儲存
          </button>
        </form>

        {/* Preset list */}
        <div className="max-h-[45dvh] overflow-y-auto overscroll-contain">
          {presets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-subtle bg-background/70 px-4 py-7 text-center">
              <p className="text-sm text-foreground-secondary">尚未儲存任何預設</p>
              <p className="mt-1 text-xs leading-relaxed text-foreground-subtle">
                將目前的
                BPM、拍號、重音、切分、音色、練習模式與計時設定命名儲存後，即可隨時一鍵切換。
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {presets.map((preset) => {
                const isActive = preset.id === activePresetId;
                const isEditing = preset.id === editingId;
                const isConfirmingDelete = preset.id === confirmDeleteId;
                const isJustUpdated = preset.id === justUpdatedId;

                if (isEditing) {
                  return (
                    <li
                      key={preset.id}
                      className="rounded-xl border border-primary/70 bg-secondary p-2.5"
                    >
                      <form onSubmit={handleCommitRename} className="flex items-center gap-2">
                        <input
                          ref={editInputRef}
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          maxLength={40}
                          aria-label="重新命名預設"
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.stopPropagation();
                              setEditingId(null);
                              setEditingName('');
                            }
                          }}
                          className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-white outline-none focus:border-primary"
                        />
                        <button
                          type="submit"
                          disabled={!editingName.trim()}
                          aria-label="儲存新名稱"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition active:scale-90 disabled:bg-border-subtle disabled:text-foreground-subtle"
                        >
                          <Check className="h-4 w-4" strokeWidth={2.4} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditingName('');
                          }}
                          aria-label="取消重新命名"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-elevated text-foreground-secondary transition hover:text-white active:scale-90"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </form>
                    </li>
                  );
                }

                return (
                  <li
                    key={preset.id}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 transition ${
                      isActive
                        ? 'border-primary/80 bg-primary/10'
                        : 'border-border-subtle bg-secondary hover:border-border-strong'
                    }`}
                  >
                    {/* Main clickable area: load preset and close */}
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPreset(preset);
                        onClose();
                      }}
                      className="min-w-0 flex-1 rounded-lg px-1.5 py-0.5 text-left transition active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-foreground">
                          {preset.name}
                        </span>
                        {isActive && (
                          <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                            使用中
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs tabular-nums text-muted-foreground">
                        <span className="font-medium text-foreground-secondary">
                          {preset.settings.bpm} BPM
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {preset.settings.beatsPerBar}/{preset.settings.beatUnit}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{SUBDIVISION_SHORT_LABEL[preset.settings.subdivision]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{SOUND_SHORT_LABEL[preset.settings.soundProfile]}</span>
                        {preset.settings.trainer.mode === 'tempo' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-primary">
                              加速 +{preset.settings.trainer.tempo.bpmStep}
                            </span>
                          </>
                        )}
                        {preset.settings.trainer.mode === 'mute' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-primary">
                              靜音 {preset.settings.trainer.mute.playBars}:
                              {preset.settings.trainer.mute.muteBars}
                            </span>
                          </>
                        )}
                        {preset.settings.timer.mode === 'bars' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-primary">
                              計時 {preset.settings.timer.bars}小節
                            </span>
                          </>
                        )}
                        {preset.settings.timer.mode === 'time' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-primary">
                              計時{' '}
                              {preset.settings.timer.minutes === 0
                                ? `${preset.settings.timer.seconds}s`
                                : `${preset.settings.timer.minutes}:${String(preset.settings.timer.seconds).padStart(2, '0')}`}
                            </span>
                          </>
                        )}
                        {preset.settings.chordCycle.enabled && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-primary">
                              轉調{' '}
                              {getTemplateShortLabel(
                                preset.settings.chordCycle.template,
                                preset.settings.chordCycle.quality,
                              )}{' '}
                              {getMovementShortLabel(preset.settings.chordCycle.movement)}
                            </span>
                          </>
                        )}
                      </div>

                      <MiniAccentDots accents={preset.settings.accents} />
                    </button>

                    {/* Row management actions */}
                    <div className="flex shrink-0 items-center gap-1">
                      {isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeletePreset(preset.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-lg bg-destructive px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-destructive active:scale-95"
                          >
                            確認刪除
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="取消刪除"
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-elevated text-foreground-secondary transition hover:text-white active:scale-90"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOverwrite(preset.id)}
                            title="以目前設定覆蓋更新"
                            aria-label={`以目前設定覆蓋更新 ${preset.name}`}
                            className={`flex h-8 w-8 items-center justify-center rounded-lg transition active:scale-90 ${
                              isJustUpdated
                                ? 'bg-primary/20 text-primary'
                                : 'text-muted-foreground hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            {isJustUpdated ? (
                              <Check className="h-4 w-4" strokeWidth={2.4} />
                            ) : (
                              <RefreshCw className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartRename(preset)}
                            title="重新命名"
                            aria-label={`重新命名 ${preset.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-white/10 hover:text-white active:scale-90"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setConfirmDeleteId(preset.id);
                            }}
                            title="刪除預設"
                            aria-label={`刪除 ${preset.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive active:scale-90"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Reset current settings to factory defaults */}
        <div className="border-t border-border-subtle pt-3">
          <button
            type="button"
            disabled={isAtDefault}
            onClick={() => {
              onResetSettings();
              onClose();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-secondary px-3.5 py-2.5 text-sm font-medium text-foreground-secondary transition hover:border-border-strong hover:text-foreground active:scale-[0.99] disabled:pointer-events-none disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2} />
            <span>重設為初始設定</span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
