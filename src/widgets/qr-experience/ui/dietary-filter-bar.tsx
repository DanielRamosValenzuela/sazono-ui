"use client";

import { useId } from "react";
import { SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DietaryFilterId } from "@/shared/lib/dietary-tags";

type DietaryFilterBarProps = {
  filters: DietaryFilterId[];
  selected: DietaryFilterId[];
  onToggle: (id: DietaryFilterId) => void;
  onClear: () => void;
  resultCount: number;
  showDisclaimer: boolean;
};

export function DietaryFilterBar({
  filters,
  selected,
  onToggle,
  onClear,
  resultCount,
  showDisclaimer,
}: DietaryFilterBarProps) {
  const t = useTranslations("QrPage");
  const labelId = useId();

  return (
    <section aria-labelledby={labelId} className="px-5 pt-4">
      <div className="flex items-center justify-between gap-2">
        <p id={labelId} className="text-sm font-medium text-foreground">
          {t("menu_filter_label")}
        </p>
        {selected.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11"
            onClick={onClear}
          >
            {t("menu_filter_clear")}
          </Button>
        ) : null}
      </div>

      <div
        role="group"
        aria-labelledby={labelId}
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {filters.map((id) => {
          const active = selected.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(id)}
              className={cn(
                "min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted"
              )}
            >
              {t(`menu_filter_${id}`)}
            </button>
          );
        })}
      </div>

      <p
        role="status"
        aria-live="polite"
        className={selected.length > 0 ? "mt-1 text-xs text-muted-foreground" : "sr-only"}
      >
        {selected.length > 0 ? t("menu_filter_results", { count: resultCount }) : ""}
      </p>

      {showDisclaimer ? (
        <p role="note" className="mt-1 text-xs leading-5 text-muted-foreground">
          {t("menu_filter_disclaimer")}
        </p>
      ) : null}
    </section>
  );
}

export function DietaryFilterEmpty({ onClear }: { onClear: () => void }) {
  const t = useTranslations("QrPage");

  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <SearchX className="size-6" />
      </div>
      <h2 className="font-heading text-xl font-bold text-foreground">
        {t("menu_filter_empty_title")}
      </h2>
      <p className="max-w-xs text-sm leading-6 text-muted-foreground">
        {t("menu_filter_empty_description")}
      </p>
      <Button type="button" variant="outline" className="min-h-11" onClick={onClear}>
        {t("menu_filter_clear")}
      </Button>
    </div>
  );
}
