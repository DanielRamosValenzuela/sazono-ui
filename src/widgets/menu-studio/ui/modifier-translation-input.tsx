"use client";

import { useTranslations } from "next-intl";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  TextInput,
} from "@/shared/ui/form-controls";
import { FieldError } from "./studio-primitives";

export const MODIFIER_TRANSLATION_MAX_LENGTH = 120;

export function ModifierTranslationInput({
  id,
  locale,
  value,
  onChange,
  disabled,
  error,
  className,
}: {
  id: string;
  locale: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
  className?: string;
}) {
  const t = useTranslations("MenuStudio");

  return (
    <FieldGroup className={className}>
      <FieldLabel htmlFor={id}>
        {t("translationSectionTitle", { locale })}
      </FieldLabel>
      <TextInput
        id={id}
        value={value}
        maxLength={MODIFIER_TRANSLATION_MAX_LENGTH}
        disabled={disabled}
        placeholder={t("translationNameLabel")}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
        onChange={(event) => onChange(event.target.value)}
      />
      <FieldHint id={`${id}-hint`}>{t("modifierTranslationHint")}</FieldHint>
      <FieldError id={`${id}-error`} message={error} />
    </FieldGroup>
  );
}
