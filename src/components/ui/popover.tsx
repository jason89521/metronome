import type { ComponentProps } from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;

export function PopoverContent({
  className = '',
  align = 'center',
  sideOffset = 8,
  collisionPadding = 12,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={`z-50 rounded-2xl border border-[#4a4a4a] bg-[#262626] text-[#e8e8e8] shadow-[0_12px_32px_rgba(0,0,0,0.6)] outline-none ${className}`}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}
