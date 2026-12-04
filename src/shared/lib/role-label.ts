"use client";

import { useTranslations } from "next-intl";

export function useRoleLabel() {
  const t = useTranslations("Shared.roles");

  const label = (role: string) => (t.has(role) ? t(role) : t("unknown"));

  return {
    label,
    labels: (roles: readonly string[]) =>
      Array.from(new Set(roles.map(label))).join(" · "),
  };
}
