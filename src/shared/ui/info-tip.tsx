"use client";

import type { ReactNode } from "react";
import { Popover } from "@base-ui/react/popover";
import { Info } from "lucide-react";
import { infoTipTriggerClass } from "./info-tip-trigger";

export type InfoTipProps = {
  label: string;
  children: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
  defaultOpen?: boolean;
};

export function InfoTip({
  label,
  children,
  side = "top",
  className,
  defaultOpen,
}: InfoTipProps) {
  return (
    <Popover.Root defaultOpen={defaultOpen}>
      <Popover.Trigger
        aria-label={label}
        className={infoTipTriggerClass(className)}
      >
        <Info className="size-4" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side={side} sideOffset={6} collisionPadding={8} className="z-50">
          <Popover.Popup
            aria-label={label}
            className="max-w-72 rounded-xl border border-border bg-popover p-3 text-sm leading-6 text-popover-foreground shadow-lg outline-none origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-(--ease-soft) data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0"
          >
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
