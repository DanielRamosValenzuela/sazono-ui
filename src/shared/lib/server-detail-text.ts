"use client";

import { useLocale } from "next-intl";

export function useServerDetailText() {
  const locale = useLocale();

  return (raw: string | null | undefined): string | null =>
    locale === "es" && raw?.trim() ? raw : null;
}
