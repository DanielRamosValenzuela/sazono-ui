"use client";

import { Copy, Plus, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  isCloseAfterBusinessDayStart,
  weekdayName,
} from "@/shared/lib/availability-format";
import { APP_TIME_ZONE } from "@/shared/lib/format";
import type { OpeningWindow } from "@/shared/types/admin";
import { CheckboxRow, TextInput } from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";

const DAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const MAX_WINDOWS_PER_DAY = 4;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DEFAULT_OPENING_HOURS: OpeningWindow[] = [1, 2, 3, 4, 5].map((day) => ({
  day,
  open: "08:00",
  close: "20:00",
}));

function sortWindows(value: OpeningWindow[]): OpeningWindow[] {
  return [...value].sort(
    (a, b) => a.day - b.day || a.open.localeCompare(b.open)
  );
}

export function openingHoursKey(value: OpeningWindow[] | null): string {
  return JSON.stringify(
    value === null
      ? null
      : sortWindows(value).map(({ day, open, close }) => ({ day, open, close }))
  );
}

export type OpeningHoursIssue = "EMPTY" | "INCOMPLETE" | "SAME_TIME" | null;

export function openingHoursIssue(
  value: OpeningWindow[] | null
): OpeningHoursIssue {
  if (value === null) {
    return null;
  }
  if (value.length === 0) {
    return "EMPTY";
  }
  if (
    value.some(
      (window) =>
        !TIME_PATTERN.test(window.open) || !TIME_PATTERN.test(window.close)
    )
  ) {
    return "INCOMPLETE";
  }
  if (value.some((window) => window.open === window.close)) {
    return "SAME_TIME";
  }
  return null;
}

type OpeningHoursEditorProps = {
  value: OpeningWindow[] | null;
  onChange: (next: OpeningWindow[] | null) => void;
  businessDayStartHour: number;
  idPrefix: string;
};

export function OpeningHoursEditor({
  value,
  onChange,
  businessDayStartHour,
  idPrefix,
}: OpeningHoursEditorProps) {
  const t = useTranslations("AdminBranch");
  const locale = useLocale();
  const issue = openingHoursIssue(value);
  const enabled = value !== null;

  const updateWindow = (index: number, patch: Partial<OpeningWindow>) => {
    if (value === null) {
      return;
    }
    onChange(
      value.map((window, current) =>
        current === index ? { ...window, ...patch } : window
      )
    );
  };

  const removeWindow = (index: number) => {
    if (value === null) {
      return;
    }
    onChange(value.filter((_, current) => current !== index));
  };

  const addWindow = (day: number) => {
    if (value === null) {
      return;
    }
    const last = value.filter((window) => window.day === day).at(-1);
    onChange([
      ...value,
      last
        ? { day, open: last.close, close: "23:59" }
        : { day, open: "08:00", close: "20:00" },
    ]);
  };

  const copyToAll = (day: number) => {
    if (value === null) {
      return;
    }
    const source = value.filter((window) => window.day === day);
    onChange(
      DAYS.flatMap((target) =>
        source.map(({ open, close }) => ({ day: target, open, close }))
      )
    );
  };

  const crossesBusinessDay =
    value?.some(
      (window) =>
        TIME_PATTERN.test(window.open) &&
        TIME_PATTERN.test(window.close) &&
        isCloseAfterBusinessDayStart(
          window.open,
          window.close,
          businessDayStartHour
        )
    ) ?? false;

  return (
    <div className="space-y-3">
      <h5 className="text-sm font-medium">{t("openingHoursTitle")}</h5>
      <CheckboxRow>
        <input
          type="checkbox"
          className="cursor-pointer"
          checked={enabled}
          onChange={(event) =>
            onChange(event.target.checked ? DEFAULT_OPENING_HOURS : null)
          }
        />
        <span>{t("openingHoursEnable")}</span>
      </CheckboxRow>

      {value !== null ? (
        <div className="space-y-3">
          <p className="text-xs leading-6 text-muted-foreground">
            {t("openingHoursHint")}
          </p>
          <p className="text-xs font-medium text-muted-foreground">
            {t("openingHoursTimezone", { timeZone: APP_TIME_ZONE })}
          </p>

          <div className="grid gap-3 lg:grid-cols-2">
            {DAYS.map((day) => {
              const dayName = weekdayName(day, locale, "long");
              const windows = value
                .map((window, index) => ({ window, index }))
                .filter((entry) => entry.window.day === day);
              return (
                <fieldset
                  key={day}
                  className="min-w-0 space-y-2 rounded-xl border border-border/70 bg-background/60 p-3"
                >
                  <legend className="px-1 text-sm font-medium capitalize">
                    {dayName}
                  </legend>
                  {windows.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      {t("openingHoursClosedDay")}
                    </p>
                  ) : (
                    windows.map(({ window, index }) => (
                      <div
                        key={index}
                        className="flex items-center gap-2"
                      >
                        <TextInput
                          id={`${idPrefix}-${day}-${index}-open`}
                          type="time"
                          value={window.open}
                          aria-label={t("openingHoursOpenLabel", {
                            day: dayName,
                          })}
                          aria-invalid={
                            !TIME_PATTERN.test(window.open) ||
                            window.open === window.close
                          }
                          onChange={(event) =>
                            updateWindow(index, { open: event.target.value })
                          }
                        />
                        <span aria-hidden="true" className="text-muted-foreground">
                          –
                        </span>
                        <TextInput
                          id={`${idPrefix}-${day}-${index}-close`}
                          type="time"
                          value={window.close}
                          aria-label={t("openingHoursCloseLabel", {
                            day: dayName,
                          })}
                          aria-invalid={
                            !TIME_PATTERN.test(window.close) ||
                            window.open === window.close
                          }
                          onChange={(event) =>
                            updateWindow(index, { close: event.target.value })
                          }
                        />
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          className="size-11 pointer-fine:size-7"
                          aria-label={t("openingHoursRemoveWindow", {
                            day: dayName,
                          })}
                          onClick={() => removeWindow(index)}
                        >
                          <X className="size-4" />
                        </Button>
                      </div>
                    ))
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={windows.length >= MAX_WINDOWS_PER_DAY}
                      onClick={() => addWindow(day)}
                    >
                      <Plus />
                      {t("openingHoursAddWindow")}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      onClick={() => copyToAll(day)}
                    >
                      <Copy />
                      {t("openingHoursCopyToAll")}
                    </Button>
                  </div>
                  {windows.length >= MAX_WINDOWS_PER_DAY ? (
                    <p className="text-xs text-muted-foreground">
                      {t("openingHoursTooMany")}
                    </p>
                  ) : null}
                </fieldset>
              );
            })}
          </div>

          {issue ? (
            <InlineAlert role="alert">
              {t(
                issue === "EMPTY"
                  ? "openingHoursEmpty"
                  : issue === "INCOMPLETE"
                    ? "openingHoursIncomplete"
                    : "openingHoursSameTime"
              )}
            </InlineAlert>
          ) : null}
          {crossesBusinessDay ? (
            <InlineAlert tone="warning">
              {t("openingHoursCloseAfterBusinessDay", {
                hour: `${String(businessDayStartHour).padStart(2, "0")}:00`,
              })}
            </InlineAlert>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
