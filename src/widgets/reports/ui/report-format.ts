import { intlNumberLocale } from "@/shared/lib/format";
export function formatPercent(value: number, locale: string, signed = false) {
  return new Intl.NumberFormat(intlNumberLocale(locale), {
    style: "percent",
    maximumFractionDigits: 2,
    signDisplay: signed ? "exceptZero" : "auto",
  }).format(value / 100);
}

export function formatDecimal(value: string | number, locale: string) {
  return new Intl.NumberFormat(intlNumberLocale(locale), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value));
}

export function formatDateKey(key: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    dateStyle: "short",
  }).format(new Date(`${key}T00:00:00Z`));
}

export function dayTick(key: string, withMonth: boolean) {
  return withMonth ? `${key.slice(8, 10)}/${key.slice(5, 7)}` : key.slice(8, 10);
}

export function negativeClass(value: string | number) {
  return Number(value) < 0 ? "text-destructive" : undefined;
}

export function formatBusinessHour(hour: number, minute = 0) {
  const normalized = (hour + 24) % 24;
  return `${String(normalized).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
