import { useCallback, useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export type UpdateCheckStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'update-available'
  | 'offline'
  | 'unsupported'
  | 'error';

const AUTO_CHECK_COOLDOWN_MS = 60_000;

function waitForInstallingWorker(worker: ServiceWorker): Promise<'installed' | 'redundant'> {
  return new Promise((resolve) => {
    if (worker.state === 'installed') {
      resolve('installed');
      return;
    }
    if (worker.state === 'redundant' || worker.state === 'activated') {
      resolve('redundant');
      return;
    }
    const handleStateChange = () => {
      if (worker.state === 'installed') {
        worker.removeEventListener('statechange', handleStateChange);
        resolve('installed');
      } else if (worker.state === 'redundant' || worker.state === 'activated') {
        worker.removeEventListener('statechange', handleStateChange);
        resolve('redundant');
      }
    };
    worker.addEventListener('statechange', handleStateChange);
  });
}

export function usePwaUpdate() {
  const [checkStatus, setCheckStatus] = useState<UpdateCheckStatus>('idle');
  const [dismissed, setDismissed] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const registrationRef = useRef<ServiceWorkerRegistration | undefined>(undefined);
  const lastAutoCheckRef = useRef<number>(0);
  const checkingRef = useRef(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      registrationRef.current = registration;
      if (registration?.waiting) {
        setNeedRefresh(true);
        setCheckStatus('update-available');
        setDismissed(false);
      }
    },
    onNeedRefresh() {
      setCheckStatus('update-available');
      setDismissed(false);
    },
  });

  useEffect(() => {
    if (needRefresh) {
      setCheckStatus('update-available');
    }
  }, [needRefresh]);

  const checkForUpdate = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = options?.silent ?? false;

      if (needRefresh) {
        setCheckStatus('update-available');
        return;
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (!silent) {
          setCheckStatus('offline');
        }
        return;
      }

      if (checkingRef.current) return;
      checkingRef.current = true;
      if (!silent) {
        setCheckStatus('checking');
      }

      try {
        let registration = registrationRef.current;
        if (!registration && 'serviceWorker' in navigator) {
          registration = await navigator.serviceWorker.getRegistration();
          registrationRef.current = registration;
        }

        if (!registration) {
          if (!silent) {
            setCheckStatus('unsupported');
          }
          return;
        }

        await registration.update();

        if (registration.waiting) {
          setNeedRefresh(true);
          setCheckStatus('update-available');
          setDismissed(false);
          return;
        }

        if (registration.installing) {
          const outcome = await waitForInstallingWorker(registration.installing);
          if (outcome === 'installed') {
            setNeedRefresh(true);
            setCheckStatus('update-available');
            setDismissed(false);
            return;
          }
        }

        if (!silent) {
          setCheckStatus('up-to-date');
        }
      } catch {
        if (!silent) {
          setCheckStatus('error');
        }
      } finally {
        checkingRef.current = false;
      }
    },
    [needRefresh, setNeedRefresh],
  );

  // Auto-check when returning to foreground or coming back online (throttled)
  useEffect(() => {
    const triggerAutoCheck = () => {
      if (needRefresh) return;
      if (document.visibilityState !== 'visible') return;
      if (!navigator.onLine) return;

      const now = Date.now();
      if (now - lastAutoCheckRef.current < AUTO_CHECK_COOLDOWN_MS) return;
      lastAutoCheckRef.current = now;
      void checkForUpdate({ silent: true });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerAutoCheck();
      }
    };

    const handleOnline = () => {
      triggerAutoCheck();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    };
  }, [checkForUpdate, needRefresh]);

  const applyUpdate = useCallback(
    async (onBeforeReload?: () => void) => {
      if (isUpdating) return;
      setIsUpdating(true);
      try {
        onBeforeReload?.();
        await updateServiceWorker(true);
      } catch {
        setIsUpdating(false);
      }
    },
    [isUpdating, updateServiceWorker],
  );

  const dismissPrompt = useCallback(() => {
    setDismissed(true);
  }, []);

  return {
    appVersion: __APP_VERSION__,
    needRefresh,
    showUpdateBanner: needRefresh && !dismissed,
    checkStatus,
    isUpdating,
    checkForUpdate: () => checkForUpdate({ silent: false }),
    applyUpdate,
    dismissPrompt,
  };
}
