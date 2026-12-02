"use client";

import { useLocale, useTranslations } from "next-intl";
import { registerApiErrorTranslator } from "@/shared/lib/api-error-message";

export function ApiErrorBridge() {
  const t = useTranslations("ApiErrors");
  const locale = useLocale();

  registerApiErrorTranslator(t, locale);

  return null;
}
