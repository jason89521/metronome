import {
  AlertCircle,
  Cloud,
  CloudOff,
  ExternalLink,
  Eye,
  EyeOff,
  RefreshCw,
  Unlink,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { GistSyncStatus } from '../hooks/useGistSync';

export interface GistSyncProps {
  isConnected: boolean;
  gistUrl: string;
  status: GistSyncStatus;
  errorMessage: string | null;
  lastSyncedAt: number | null;
  onConnect: (token: string) => Promise<boolean>;
  onSyncNow: () => void;
  onDisconnect: () => void;
}

interface GistSyncSectionProps extends GistSyncProps {
  sheetOpen: boolean;
}

function formatSyncTime(timestamp: number | null): string {
  if (!timestamp) return '尚未同步';
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `上次同步：${month}/${day} ${hours}:${minutes}`;
}

export function GistSyncSection({
  sheetOpen,
  isConnected,
  gistUrl,
  status,
  errorMessage,
  lastSyncedAt,
  onConnect,
  onSyncNow,
  onDisconnect,
}: GistSyncSectionProps) {
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  useEffect(() => {
    if (!sheetOpen) {
      setShowToken(false);
      setConfirmDisconnect(false);
    }
  }, [sheetOpen]);

  const isBusy = status === 'connecting' || status === 'syncing';

  const handleSubmitConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim() || isBusy) return;
    const ok = await onConnect(tokenInput);
    if (ok) {
      setTokenInput('');
      setShowToken(false);
    }
  };

  return (
    <div>
      <p className="mb-2.5 text-xs text-muted-foreground">雲端同步（GitHub Gist）</p>

      {isConnected ? (
        <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-secondary px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                {status === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
                ) : (
                  <Cloud className="h-4 w-4 shrink-0 text-primary" />
                )}
                <span>
                  {status === 'syncing'
                    ? '同步中…'
                    : status === 'error'
                      ? '同步失敗'
                      : '已連線至 GitHub Gist'}
                </span>
              </div>
              <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                {formatSyncTime(lastSyncedAt)}
              </div>
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={onSyncNow}
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground-secondary transition hover:border-primary hover:text-primary active:scale-95 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`}
                strokeWidth={1.8}
              />
              <span>{isBusy ? '同步中…' : '立即同步'}</span>
            </button>
          </div>

          {status === 'error' && errorMessage && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive"
            >
              {errorMessage}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-2.5">
            {gistUrl ? (
              <a
                href={gistUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground transition hover:text-foreground"
              >
                <span>檢視 Gist</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <span className="text-xs text-muted-foreground">僅同步預設清單</span>
            )}

            {confirmDisconnect ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onDisconnect();
                    setConfirmDisconnect(false);
                  }}
                  className="rounded-lg bg-destructive px-2.5 py-1 text-xs font-semibold text-white transition active:scale-95"
                >
                  確認解除
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDisconnect(false)}
                  className="rounded-lg bg-surface-elevated px-2.5 py-1 text-xs text-foreground-secondary transition hover:text-foreground active:scale-95"
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmDisconnect(true)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
              >
                <Unlink className="h-3.5 w-3.5" />
                <span>解除連線</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmitConnect}
          className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-secondary px-4 py-3"
        >
          <div className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-foreground-subtle" />
            <div>
              <p>
                貼上 GitHub Fine-grained Token 即可自動跨裝置同步預設清單（僅需{' '}
                <span className="text-foreground-secondary">Account → Gists: Read and write</span>{' '}
                權限，Token 僅存於本機）。
              </p>
              <a
                href="https://github.com/settings/personal-access-tokens/new"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-primary hover:underline"
              >
                <span>前往 GitHub 建立 Token</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <input
                type={showToken ? 'text' : 'password'}
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder="github_pat_…"
                aria-label="GitHub Personal Access Token"
                className="w-full rounded-xl border border-border bg-background py-2 pr-9 pl-3 text-xs text-foreground placeholder-foreground-subtle outline-none transition focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? '隱藏 Token' : '顯示 Token'}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition hover:text-foreground"
              >
                {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={!tokenInput.trim() || isBusy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary-hover active:scale-95 disabled:bg-accent disabled:text-foreground-subtle"
            >
              {isBusy && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
              <span>{isBusy ? '連線中…' : '連線'}</span>
            </button>
          </div>

          {status === 'error' && errorMessage && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive"
            >
              {errorMessage}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
