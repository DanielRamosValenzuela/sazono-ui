const FALLBACK_TIME_ZONE = "America/Santiago";

export type ScheduleWhen = {
  kind: "today" | "tomorrow" | "weekday";
  time: string;
  weekday: string;
};

function resolveTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return timeZone;
  } catch {
    return FALLBACK_TIME_ZONE;
  }
}

function dayKey(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const read = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "0";

  return Date.UTC(Number(read("year")), Number(read("month")) - 1, Number(read("day")));
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function describeWhen(
  date: Date,
  timeZone: string,
  now: Date,
  locale: string,
): ScheduleWhen {
  const zone = resolveTimeZone(timeZone);
  const diffDays = Math.round((dayKey(date, zone) - dayKey(now, zone)) / DAY_MS);
  const time = new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
  const weekday = new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    weekday: "long",
  }).format(date);

  return {
    kind: diffDays <= 0 ? "today" : diffDays === 1 ? "tomorrow" : "weekday",
    time,
    weekday,
  };
}
