export type WeekdayStyle = "long" | "short" | "narrow";

export function weekdayName(
  day: number,
  locale: string,
  style: WeekdayStyle = "long"
): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: style,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2024, 0, day)));
}

export function formatDayRanges(
  days: number[] | null,
  locale: string
): string {
  const sorted = Array.from(new Set(days ?? [])).sort((a, b) => a - b);
  if (sorted.length === 0 || sorted.length === 7) {
    return "";
  }
  const groups: number[][] = [];
  for (const day of sorted) {
    const last = groups[groups.length - 1];
    if (last && last[last.length - 1] === day - 1) {
      last.push(day);
    } else {
      groups.push([day]);
    }
  }
  return groups
    .map((group) =>
      group.length === 1
        ? weekdayName(group[0], locale, "short")
        : group.length === 2
          ? `${weekdayName(group[0], locale, "short")}, ${weekdayName(group[1], locale, "short")}`
          : `${weekdayName(group[0], locale, "short")}-${weekdayName(group[group.length - 1], locale, "short")}`
    )
    .join(", ");
}

export function formatAvailabilitySummary(
  availability: {
    days: number[] | null;
    from: string | null;
    until: string | null;
  },
  locale: string
): string {
  const hours =
    availability.from && availability.until
      ? `${availability.from}-${availability.until}`
      : "";
  return [hours, formatDayRanges(availability.days, locale)]
    .filter(Boolean)
    .join(" · ");
}

function toMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function isCloseAfterBusinessDayStart(
  open: string,
  close: string,
  startHour: number
): boolean {
  const closeMinutes = toMinutes(close);
  return (
    closeMinutes <= toMinutes(open) &&
    closeMinutes > 0 &&
    closeMinutes > startHour * 60
  );
}
