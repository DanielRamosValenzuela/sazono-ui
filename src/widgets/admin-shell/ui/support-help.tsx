"use client";

import { LifeBuoy } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { envValue } from "@/shared/config/env-value";

const SUPPORT_CONTACT = envValue(process.env.NEXT_PUBLIC_SUPPORT_CONTACT) ?? "";

function toSupportHref(contact: string) {
  if (contact.includes("@")) {
    return `mailto:${contact}`;
  }

  if (/^https?:\/\//.test(contact)) {
    return contact;
  }

  return `https://wa.me/${contact.replace(/\D/g, "")}`;
}

export function SupportHelp({ className }: { className?: string }) {
  const t = useTranslations("AdminShell");

  if (!SUPPORT_CONTACT) {
    return null;
  }

  return (
    <a
      href={toSupportHref(SUPPORT_CONTACT)}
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
