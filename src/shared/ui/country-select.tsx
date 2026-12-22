"use client";

import type { ComponentProps } from "react";
import { useLocale, useTranslations } from "next-intl";
import { COUNTRY_CODES } from "@/shared/lib/countries";
import { SelectInput } from "@/shared/ui/form-controls";

export function CountrySelect(props: ComponentProps<typeof SelectInput>) {
  const t = useTranslations("AdminBootstrap");
  const names = new Intl.DisplayNames([useLocale()], { type: "region" });

  return (
    <SelectInput {...props}>
      {COUNTRY_CODES.map((code) => (
        <option key={code} value={code}>
          {code === "ZZ" ? t("countryOther") : names.of(code)}
        </option>
      ))}
    </SelectInput>
  );
}
