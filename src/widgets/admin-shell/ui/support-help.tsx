"use client";

import { LifeBuoy } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { getSupportHref } from "@/shared/lib/support-contact";

export function SupportHelp({ className }: { className?: string }) {
  const t = useTranslations("AdminShell");
  const href = getSupportHref();

  if (!href) {
    return null;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground",
        className,
      )}
    >
      <LifeBuoy className="size-4" aria-hidden />
      {t("helpLabel")}
    </a>
  );
}
