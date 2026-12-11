"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "@/shared/lib/theme";
import type { ThemePreference } from "@/shared/lib/theme-config";
import { useClientReady } from "@/shared/lib/use-client-ready";
import { SelectInput } from "@/shared/ui/form-controls";

const OPTIONS: ThemePreference[] = ["system", "light", "dark"];

export function ThemeSelect({ id }: { id: string }) {
  const t = useTranslations("Profile");
  const { theme, setTheme } = useTheme();
  const mounted = useClientReady();

  return (
    <SelectInput
      id={id}
      value={mounted ? theme : "system"}
      aria-label={t("theme")}
      onChange={(event) => setTheme(event.target.value as ThemePreference)}
    >
      {OPTIONS.map((option) => (
        <option key={option} value={option}>
          {t(`theme_${option}`)}
        </option>
      ))}
    </SelectInput>
  );
}
