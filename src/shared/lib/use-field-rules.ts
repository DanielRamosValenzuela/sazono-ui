"use client";

import { useTranslations } from "next-intl";

export const MIN_LOGIN_PASSWORD_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function useFieldRules() {
  const t = useTranslations("Shared.validation");

  return {
    text: () => ({
      validate: (value: string) => value.trim().length > 0 || t("required"),
    }),
    email: () => ({
      validate: (value: string) => {
        const email = value.trim();

        if (!email) {
          return t("required");
        }

        return EMAIL_PATTERN.test(email) || t("email");
      },
    }),
    password: (min: number) => ({
      validate: (value: string) => {
        if (!value) {
          return t("required");
        }

        return value.length >= min || t("minLength", { min });
      },
    }),
  };
}
