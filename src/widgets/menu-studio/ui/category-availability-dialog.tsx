"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { menusApi } from "@/shared/api/menus-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import {
  formatDayRanges,
  weekdayName,
} from "@/shared/lib/availability-format";
import type { CategoryAvailability } from "@/shared/types/menu";
import { CheckboxRow, FieldGroup, FieldLabel, TextInput } from "@/shared/ui/form-controls";

const DAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

type CategoryAvailabilityDialogProps = {
  accessToken: string;
  menuCategoryId: string;
  categoryName: string;
  availability: CategoryAvailability | null;
  onClose: () => void;
};

export function CategoryAvailabilityDialog({
  accessToken,
  menuCategoryId,
  categoryName,
  availability,
  onClose,
}: CategoryAvailabilityDialogProps) {
  const t = useTranslations("MenuStudio");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [days, setDays] = useState<number[]>(availability?.days ?? []);
  const [allDay, setAllDay] = useState(
    !availability?.from || !availability?.until
  );
  const [from, setFrom] = useState(availability?.from ?? "07:00");
  const [until, setUntil] = useState(availability?.until ?? "12:00");

  const normalizedDays =
    days.length === 0 || days.length === 7
      ? null
      : [...days].sort((a, b) => a - b);
  const hoursValid =
    allDay || (TIME_PATTERN.test(from) && TIME_PATTERN.test(until) && from !== until);
  const restricts = normalizedDays !== null || !allDay;
  const canSave = hoursValid && restricts;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["menus", "detail"] });
    void queryClient.invalidateQueries({
      queryKey: ["orders", "published-menu"],
    });
  };

  const save = useMutation({
    mutationFn: (next: CategoryAvailability | null) =>
      menusApi.setCategoryAvailability(accessToken, menuCategoryId, next),
    onSuccess: (_result, next) => {
      refresh();
      if (next === null) {
        toast.success(t("categoryAvailabilityCleared"), {
          action: {
            label: t("categoryAvailabilityUndo"),
            onClick: () => {
              menusApi
                .setCategoryAvailability(accessToken, menuCategoryId, availability)
                .then(refresh)
                .catch((error) => toast.error(apiErrorMessage(error)));
            },
          },
        });
      } else {
        toast.success(t("categoryAvailabilitySaved"));
      }
      onClose();
    },
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  const toggleDay = (day: number) =>
    setDays((current) =>
      current.includes(day)
        ? current.filter((value) => value !== day)
        : [...current, day]
    );

  const dayText =
    formatDayRanges(normalizedDays, locale) || t("categoryAvailabilityEveryDay");
  const hoursText = allDay
    ? t("categoryAvailabilityAllDay").toLowerCase()
    : t("categoryAvailabilityHoursRange", { from, until });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88dvh] max-w-lg overflow-y-auto">
        <DialogHeader className="pr-8">
          <DialogTitle>{t("categoryAvailabilityTitle")}</DialogTitle>
          <DialogDescription>
            {t("categoryAvailabilityDescription")}
          </DialogDescription>
          <p className="text-sm font-medium">
            {t("categoryAvailabilityDescriptionFor", { name: categoryName })}
          </p>
        </DialogHeader>

        <div className="space-y-4">
          <FieldGroup>
            <p
              id="category-availability-days"
              className="text-sm font-medium tracking-[0.01em]"
            >
              {t("categoryAvailabilityDays")}
            </p>
            <div
              role="group"
              aria-labelledby="category-availability-days"
              className="flex flex-wrap gap-2"
            >
              {DAYS.map((day) => {
                const selected = days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selected}
                    aria-label={weekdayName(day, locale, "long")}
                    onClick={() => toggleDay(day)}
                    className={cn(
                      "flex size-11 cursor-pointer items-center justify-center rounded-full border text-sm font-medium uppercase transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 pointer-fine:size-9",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground hover:bg-muted"
                    )}
                  >
                    {weekdayName(day, locale, "narrow")}
                  </button>
                );
              })}
            </div>
          </FieldGroup>

          <CheckboxRow>
            <input
              type="checkbox"
              className="cursor-pointer"
              checked={allDay}
              onChange={(event) => setAllDay(event.target.checked)}
            />
            <span>{t("categoryAvailabilityAllDay")}</span>
          </CheckboxRow>

          {allDay ? null : (
            <div className="grid grid-cols-2 gap-3">
              <FieldGroup>
                <FieldLabel htmlFor="category-availability-from">
                  {t("categoryAvailabilityFrom")}
                </FieldLabel>
                <TextInput
                  id="category-availability-from"
                  type="time"
                  value={from}
                  aria-invalid={!hoursValid}
                  onChange={(event) => setFrom(event.target.value)}
                />
              </FieldGroup>
              <FieldGroup>
                <FieldLabel htmlFor="category-availability-until">
                  {t("categoryAvailabilityUntil")}
                </FieldLabel>
                <TextInput
                  id="category-availability-until"
                  type="time"
                  value={until}
                  aria-invalid={!hoursValid}
                  onChange={(event) => setUntil(event.target.value)}
                />
              </FieldGroup>
            </div>
          )}

          {canSave ? (
            <p
              aria-live="polite"
              className="rounded-xl bg-muted/60 px-3 py-2 text-sm text-foreground"
            >
              {t("categoryAvailabilityPreview", {
                days: dayText,
                hours: hoursText,
              })}
            </p>
          ) : (
            <p role="status" className="text-xs leading-6 text-muted-foreground">
              {t("categoryAvailabilityNeedsRestriction")}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2">
          {availability ? (
            <Button
              type="button"
              variant="ghost"
              disabled={save.isPending}
              onClick={() => save.mutate(null)}
            >
              {t("categoryAvailabilityClear")}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            disabled={save.isPending}
            onClick={onClose}
          >
            {t("categoryEditCancel")}
          </Button>
          <Button
            type="button"
            disabled={!canSave || save.isPending}
            onClick={() =>
              save.mutate({
                days: normalizedDays,
                from: allDay ? null : from,
                until: allDay ? null : until,
              })
            }
          >
            {save.isPending ? <Spinner /> : null}
            {t("categoryAvailabilitySave")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
