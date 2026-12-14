import { useEffect, useId, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';

interface UpdateBannerProps {
  open: boolean;
  suppressed: boolean;
  isUpdating: boolean;
  onApplyUpdate: () => void;
  onDismiss: () => void;
}

export function UpdateBanner({
  open,
  suppressed,
  isUpdating,
  onApplyUpdate,
  onDismiss,
}: UpdateBannerProps) {
  const popoverId = useId();
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const announcedRef = useRef(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const visible = open && !suppressed;

  // Sync native manual popover (top-layer without light-dismiss) with graceful fallback
  useEffect(() => {
    const el = popoverRef.current;
    if (!el || typeof el.showPopover !== 'function') return;

    try {
      if (visible) {
        if (!el.matches(':popover-open')) {
          el.showPopover();
        }
      } else if (el.matches(':popover-open')) {
        el.hidePopover();
      }
    } catch {
      // Ignore InvalidStateError if element is disconnected during unmount
    }
  }, [visible]);

  // Announce availability once per banner appearance using ariaNotify with live-region fallback
  useEffect(() => {
    if (!visible) {
      if (!open) {
        announcedRef.current = false;
        setLiveAnnouncement('');
      }
      return;
    }

    if (announcedRef.current) return;
    announcedRef.current = true;

    const message = '有新版本可用，可點擊立即更新。';
    if (typeof document !== 'undefined' && typeof document.ariaNotify === 'function') {
      document.ariaNotify(message);
    } else {
      setLiveAnnouncement(message);
    }
  }, [open, visible]);

  const supportsPopover =
    typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

  return (
    <div role="region" aria-label="應用程式通知">
      {/* Live-region fallback for browsers without document.ariaNotify */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <div
        id={popoverId}
        ref={popoverRef}
        {...(supportsPopover ? { popover: 'manual' as const } : {})}
        hidden={!supportsPopover && !visible}
        className={`fixed top-[calc(max(env(safe-area-inset-top),0.75rem)+3.6rem)] right-auto bottom-auto left-1/2 z-50 m-0 w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-full border border-[#a6ff1a]/45 bg-[#242424]/95 px-3.5 py-2 text-[#e8e8e8] shadow-[0_12px_32px_rgba(0,0,0,0.65)] backdrop-blur-md transition-opacity duration-200 motion-reduce:transition-none ${
          visible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#e8e8e8]">
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 text-[#a6ff1a] ${isUpdating ? 'animate-spin' : ''}`}
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>有新版本可用</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isUpdating}
              onClick={onApplyUpdate}
              className="rounded-full bg-[#a6ff1a] px-3 py-1 text-xs font-semibold text-[#1b1b1b] transition active:scale-95 hover:bg-[#b8ff47] disabled:opacity-60"
            >
              {isUpdating ? '更新中…' : '立即更新'}
            </button>

            <button
              type="button"
              disabled={isUpdating}
              {...(supportsPopover
                ? { popoverTarget: popoverId, popoverTargetAction: 'hide' as const }
                : {})}
              onClick={onDismiss}
              className="rounded-full border border-[#4a4a4a] bg-[#303030] px-2.5 py-1 text-xs font-medium text-[#bdbdbd] transition active:scale-95 hover:border-[#666] hover:text-white disabled:opacity-50"
            >
              稍後
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
