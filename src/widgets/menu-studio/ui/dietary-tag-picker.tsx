"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { DIETARY_TAGS, type DietaryTag } from "@/shared/lib/dietary-tags";
import { FieldHint } from "@/shared/ui/form-controls";

type DietaryTagPickerProps = {
  value: DietaryTag[];
  disabled?: boolean;
  onChange: (value: DietaryTag[]) => void;
};

export function DietaryTagPicker({
  value,
  disabled,
  onChange,
}: DietaryTagPickerProps) {
  const t = useTranslations("DietaryTags");
  const tStudio = useTranslations("MenuStudio");

  const toggle = (tag: DietaryTag) => {
    onChange(
      value.includes(tag)
        ? value.filter((entry) => entry !== tag)
        : [...value, tag],
    );
  };

  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium text-foreground">
        {tStudio("dietaryTagsLabel")}
      </p>
      <div
        role="group"
        aria-label={tStudio("dietaryTagsLabel")}
        className="flex flex-wrap gap-2"
      >
        {DIETARY_TAGS.map((tag) => {
          const selected = value.includes(tag);

          return (
            <button
              key={tag}
              type="button"
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => toggle(tag)}
              className={cn(
                "min-h-11 rounded-full border px-4 text-sm font-medium transition-colors disabled:opacity-60",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted",
              )}
            >
              {t(tag)}
            </button>
          );
        })}
      </div>
      <FieldHint>{tStudio("dietaryTagsHint")}</FieldHint>
    </div>
  );
}
