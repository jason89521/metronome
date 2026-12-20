import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function BottomSheet({ open, title, onClose, children }: BottomSheetProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="top-auto right-0 bottom-0 left-0 max-h-[85dvh] w-full max-w-none translate-x-0 translate-y-0 gap-0 overflow-y-auto overscroll-contain rounded-t-[20px] rounded-b-none border-t border-border bg-card p-0 text-foreground shadow-[0_-12px_40px_rgba(0,0,0,0.65)] ring-0 transition-[translate,opacity] duration-200 ease-out data-open:animate-none data-closed:animate-none data-starting-style:translate-y-6 data-starting-style:opacity-0 data-ending-style:translate-y-4 data-ending-style:opacity-0 motion-reduce:transition-none sm:max-w-[440px] min-[520px]:right-auto min-[520px]:bottom-6 min-[520px]:left-1/2 min-[520px]:max-w-[440px] min-[520px]:-translate-x-1/2 min-[520px]:rounded-[20px] min-[520px]:border"
      >
        <div className="flex flex-col px-5 pt-4 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
          <DialogHeader className="mb-4 flex-row items-center justify-between gap-2">
            <DialogTitle className="text-base font-medium tracking-wide text-foreground">
              {title}
            </DialogTitle>
            <DialogClose
              aria-label="關閉視窗"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-elevated text-foreground-secondary transition hover:text-white active:scale-90"
            >
              <X className="h-4 w-4" />
            </DialogClose>
          </DialogHeader>
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
