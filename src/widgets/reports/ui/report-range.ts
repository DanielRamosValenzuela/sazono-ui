import { APP_TIME_ZONE } from "@/shared/lib/format";

export const MAX_RANGE_DAYS = 366;
export const MAX_CSV_RANGE_DAYS = 92;
const DAY_MS = 86_400_000;

export const RANGE_PRESETS = [
  "today",
  "yesterday",
  "last7",
  "thisMonth",
  "lastMonth",
  "custom",
] as const;

export type RangePreset = (typeof RANGE_PRESETS)[number];

export type DateRange = { from: string; to: string };

export function isRangePreset(value: string | null): value is RangePreset {
  return RANGE_PRESETS.some((preset) => preset === value);
}

export function todayKey(startHour = 0): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
  }).format(new Date(Date.now() - startHour * 3_600_000));
}

function keyToUtc(key: string): number {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function isValidDateKey(key: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(key) &&
    new Date(keyToUtc(key)).toISOString().slice(0, 10) === key
  );
}

export function rangeDays(from: string, to: string): number {
  return Math.round((keyToUtc(to) - keyToUtc(from)) / DAY_MS) + 1;
}

export function addDays(key: string, days: number): string {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

export function resolveRange(
  preset: RangePreset,
  custom: Partial<DateRange>,
  startHour = 0,
): DateRange {
  const today = todayKey(startHour);

  switch (preset) {
    case "yesterday": {
      const yesterday = addDays(today, -1);
      return { from: yesterday, to: yesterday };
    }
    case "last7":
      return { from: addDays(today, -6), to: today };
    case "thisMonth":
      return { from: `${today.slice(0, 8)}01`, to: today };
    case "lastMonth": {
      const to = addDays(`${today.slice(0, 8)}01`, -1);
      return { from: `${to.slice(0, 8)}01`, to };
    }
    case "custom":
      return { from: custom.from || today, to: custom.to || today };
    default:
      return { from: today, to: today };
  }
}

export function formatReportDateTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: APP_TIME_ZONE,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso));
}
