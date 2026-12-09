import { cn } from "@/lib/utils";

const INFO_TIP_TRIGGER_CLASS =
  "inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted aria-expanded:text-foreground pointer-coarse:size-11";

export function infoTipTriggerClass(className?: string) {
  return cn(INFO_TIP_TRIGGER_CLASS, className);
}
