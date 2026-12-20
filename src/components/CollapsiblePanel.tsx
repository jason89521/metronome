import type { ReactNode } from 'react';

interface CollapsiblePanelProps {
  open: boolean;
  children: ReactNode;
}

export function CollapsiblePanel({ open, children }: CollapsiblePanelProps) {
  return (
    <div
      aria-hidden={!open}
      inert={!open || undefined}
      className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out motion-reduce:transition-none ${
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
      }`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
