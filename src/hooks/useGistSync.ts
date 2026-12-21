import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createSyncGist,
  findSyncGist,
  GIST_SYNC_SCHEMA_VERSION,
  type GistSyncPayload,
  getSyncErrorMessage,
  mergePresetsFirstConnect,
  readSyncGist,
  updateSyncGist,
} from '../lib/gistSync';
import type { MetronomePreset } from '../types/metronome';

const STORAGE_KEY = 'metronome:gist-sync:v1';
const AUTO_PUSH_DEBOUNCE_MS = 1200;
const VISIBILITY_SYNC_COOLDOWN_MS = 10_000;

export type GistSyncStatus = 'idle' | 'connecting' | 'syncing' | 'synced' | 'error';

interface StoredGistConfig {
  token: string;
  gistId: string;
  gistUrl: string;
  lastSyncedAt: number | null;
  lastSyncedUpdatedAt: number | null;
}

interface UseGistSyncOptions {
  presets: MetronomePreset[];
  presetsUpdatedAt: number;
  replacePresetsFromSync: (presets: MetronomePreset[], updatedAt: number) => void;
}

function loadGistConfig(): StoredGistConfig | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredGistConfig>;
    if (
      typeof parsed.token !== 'string' ||
      !parsed.token.trim() ||
      typeof parsed.gistId !== 'string' ||
      !parsed.gistId.trim()
    ) {
      return null;
    }
    return {
      token: parsed.token.trim(),
      gistId: parsed.gistId.trim(),
      gistUrl: typeof parsed.gistUrl === 'string' ? parsed.gistUrl : '',
      lastSyncedAt:
        typeof parsed.lastSyncedAt === 'number' && Number.isFinite(parsed.lastSyncedAt)
          ? parsed.lastSyncedAt
          : null,
      lastSyncedUpdatedAt:
        typeof parsed.lastSyncedUpdatedAt === 'number' &&
        Number.isFinite(parsed.lastSyncedUpdatedAt)
          ? parsed.lastSyncedUpdatedAt
          : null,
    };
  } catch {
    return null;
  }
}

function saveGistConfig(config: StoredGistConfig | null) {
  try {
    if (config === null) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function useGistSync({
  presets,
  presetsUpdatedAt,
  replacePresetsFromSync,
}: UseGistSyncOptions) {
  const [config, setConfig] = useState<StoredGistConfig | null>(loadGistConfig);
  const [status, setStatus] = useState<GistSyncStatus>(() => (config ? 'synced' : 'idle'));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const configRef = useRef<StoredGistConfig | null>(config);
  const presetsRef = useRef<MetronomePreset[]>(presets);
  const presetsUpdatedAtRef = useRef<number>(presetsUpdatedAt);
  const isBusyRef = useRef(false);
  const pushTimerRef = useRef<number | null>(null);
  const lastAutoCheckRef = useRef<number>(0);

  configRef.current = config;
  presetsRef.current = presets;
  presetsUpdatedAtRef.current = presetsUpdatedAt;

  const persistConfig = useCallback((next: StoredGistConfig | null) => {
    configRef.current = next;
    setConfig(next);
    saveGistConfig(next);
  }, []);

  const clearPendingPush = useCallback(() => {
    if (pushTimerRef.current !== null) {
      window.clearTimeout(pushTimerRef.current);
      pushTimerRef.current = null;
    }
  }, []);

  const syncNow = useCallback(
    async (options?: { silent?: boolean }) => {
      const activeConfig = configRef.current;
      if (!activeConfig || isBusyRef.current) return;

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (!options?.silent) {
          setStatus('error');
          setErrorMessage('目前離線，恢復連線後將自動同步');
        }
        return;
      }

      clearPendingPush();
      isBusyRef.current = true;
      setStatus('syncing');
      setErrorMessage(null);

      try {
        const { payload: remote, htmlUrl } = await readSyncGist(
          activeConfig.token,
          activeConfig.gistId,
        );

        const localPresets = presetsRef.current;
        const localUpdatedAt = presetsUpdatedAtRef.current;
        let syncedUpdatedAt = remote.updatedAt;
        let resolvedUrl = htmlUrl || activeConfig.gistUrl;

        if (remote.updatedAt > localUpdatedAt) {
          replacePresetsFromSync(remote.presets, remote.updatedAt);
          syncedUpdatedAt = remote.updatedAt;
        } else if (localUpdatedAt > remote.updatedAt) {
          const pushPayload: GistSyncPayload = {
            version: GIST_SYNC_SCHEMA_VERSION,
            updatedAt: localUpdatedAt,
            presets: localPresets,
          };
          const updated = await updateSyncGist(
            activeConfig.token,
            activeConfig.gistId,
            pushPayload,
          );
          resolvedUrl = updated.htmlUrl || resolvedUrl;
          syncedUpdatedAt = localUpdatedAt;
        }

        // Guard against disconnect while request was in-flight
        if (!configRef.current || configRef.current.gistId !== activeConfig.gistId) {
          return;
        }

        const now = Date.now();
        lastAutoCheckRef.current = now;
        persistConfig({
          ...activeConfig,
          gistUrl: resolvedUrl,
          lastSyncedAt: now,
          lastSyncedUpdatedAt: syncedUpdatedAt,
        });
        setStatus('synced');
      } catch (error) {
        if (!configRef.current || configRef.current.gistId !== activeConfig.gistId) {
          return;
        }
        setStatus('error');
        setErrorMessage(getSyncErrorMessage(error));
      } finally {
        isBusyRef.current = false;
      }
    },
    [clearPendingPush, persistConfig, replacePresetsFromSync],
  );

  const connect = useCallback(
    async (rawToken: string): Promise<boolean> => {
      const token = rawToken.trim();
      if (!token) {
        setStatus('error');
        setErrorMessage('請輸入 GitHub Personal Access Token');
        return false;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setStatus('error');
        setErrorMessage('目前離線，請連線後再綁定 GitHub Gist');
        return false;
      }

      clearPendingPush();
      isBusyRef.current = true;
      setStatus('connecting');
      setErrorMessage(null);

      try {
        const localPresets = presetsRef.current;
        const localUpdatedAt = presetsUpdatedAtRef.current;
        const existing = await findSyncGist(token);

        let gistId: string;
        let gistUrl: string;
        let syncedUpdatedAt: number;

        if (existing) {
          gistId = existing.gistId;
          gistUrl = existing.htmlUrl;
          const { payload: remote, htmlUrl } = await readSyncGist(token, gistId);
          gistUrl = htmlUrl || gistUrl;

          if (localPresets.length === 0 && remote.presets.length > 0) {
            syncedUpdatedAt = remote.updatedAt;
            replacePresetsFromSync(remote.presets, syncedUpdatedAt);
          } else if (remote.presets.length === 0 && localPresets.length > 0) {
            syncedUpdatedAt = Math.max(localUpdatedAt, Date.now());
            const updated = await updateSyncGist(token, gistId, {
              version: GIST_SYNC_SCHEMA_VERSION,
              updatedAt: syncedUpdatedAt,
              presets: localPresets,
            });
            gistUrl = updated.htmlUrl || gistUrl;
            replacePresetsFromSync(localPresets, syncedUpdatedAt);
          } else if (localPresets.length > 0 && remote.presets.length > 0) {
            const merged = mergePresetsFirstConnect(localPresets, remote.presets);
            syncedUpdatedAt = Math.max(localUpdatedAt, remote.updatedAt, Date.now());
            const updated = await updateSyncGist(token, gistId, {
              version: GIST_SYNC_SCHEMA_VERSION,
              updatedAt: syncedUpdatedAt,
              presets: merged,
            });
            gistUrl = updated.htmlUrl || gistUrl;
            replacePresetsFromSync(merged, syncedUpdatedAt);
          } else {
            syncedUpdatedAt = Math.max(localUpdatedAt, remote.updatedAt);
          }
        } else {
          syncedUpdatedAt = localUpdatedAt || Date.now();
          const created = await createSyncGist(token, {
            version: GIST_SYNC_SCHEMA_VERSION,
            updatedAt: syncedUpdatedAt,
            presets: localPresets,
          });
          gistId = created.gistId;
          gistUrl = created.htmlUrl;
          if (localUpdatedAt !== syncedUpdatedAt) {
            replacePresetsFromSync(localPresets, syncedUpdatedAt);
          }
        }

        const now = Date.now();
        lastAutoCheckRef.current = now;
        persistConfig({
          token,
          gistId,
          gistUrl,
          lastSyncedAt: now,
          lastSyncedUpdatedAt: syncedUpdatedAt,
        });
        setStatus('synced');
        return true;
      } catch (error) {
        setStatus('error');
        setErrorMessage(getSyncErrorMessage(error));
        return false;
      } finally {
        isBusyRef.current = false;
      }
    },
    [clearPendingPush, persistConfig, replacePresetsFromSync],
  );

  const disconnect = useCallback(() => {
    clearPendingPush();
    persistConfig(null);
    setStatus('idle');
    setErrorMessage(null);
  }, [clearPendingPush, persistConfig]);

  // Auto-push when local presets change (debounced)
  useEffect(() => {
    const activeConfig = configRef.current;
    if (!activeConfig) return;
    if (presetsUpdatedAt === 0 || presetsUpdatedAt === activeConfig.lastSyncedUpdatedAt) {
      return;
    }

    clearPendingPush();
    pushTimerRef.current = window.setTimeout(() => {
      pushTimerRef.current = null;
      void syncNow({ silent: true });
    }, AUTO_PUSH_DEBOUNCE_MS);

    return clearPendingPush;
  }, [clearPendingPush, presetsUpdatedAt, syncNow]);

  // Auto-sync on mount, visibilitychange (returning to foreground), and online
  const connectedGistId = config?.gistId ?? null;
  useEffect(() => {
    if (!connectedGistId) return;

    if (Date.now() - lastAutoCheckRef.current >= VISIBILITY_SYNC_COOLDOWN_MS) {
      void syncNow({ silent: true });
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastAutoCheckRef.current < VISIBILITY_SYNC_COOLDOWN_MS) return;
      void syncNow({ silent: true });
    };

    const handleOnline = () => {
      void syncNow({ silent: true });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    };
  }, [connectedGistId, syncNow]);

  return {
    isConnected: Boolean(config),
    gistUrl: config?.gistUrl ?? '',
    status,
    errorMessage,
    lastSyncedAt: config?.lastSyncedAt ?? null,
    connect,
    syncNow,
    disconnect,
  };
}
