const CURRENCY_LOCALES: Record<string, string> = {
  CLP: "es-CL",
  USD: "en-US",
  EUR: "de-DE",
  MXN: "es-MX",
  COP: "es-CO",
  PEN: "es-PE",
  ARS: "es-AR",
  UYU: "es-UY",
};

export function formatMoney(
  amount: string | number,
  currency = "CLP",
  locale?: string
) {
  const resolvedLocale = locale ?? CURRENCY_LOCALES[currency] ?? "es-CL";

  const value = Number(amount);
  const formatted = new Intl.NumberFormat(resolvedLocale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Math.abs(value));

  return Math.round(value) < 0 ? `-${formatted}` : formatted;
}

export const APP_TIME_ZONE = "America/Santiago";

export function intlNumberLocale(locale: string) {
  return locale === "es" ? "es-CL" : "en-US";
}

export function formatAppDateTime(
  value: string | number | Date,
  locale: string,
  options: Intl.DateTimeFormatOptions
) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: APP_TIME_ZONE,
    ...options,
  }).format(new Date(value));
}
