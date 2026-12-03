import { APP_TIME_ZONE } from "@/shared/lib/format";

function zoneOffsetMs(timestamp: number) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(timestamp));
  const value = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);

  return (
    Date.UTC(
      value("year"),
      value("month") - 1,
      value("day"),
      value("hour"),
      value("minute"),
      value("second"),
    ) -
    Math.floor(timestamp / 1000) * 1000
  );
}

export function dayBoundIso(dateKey: string, end: boolean) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const wall = end
    ? Date.UTC(year, month - 1, day, 23, 59, 59, 999)
    : Date.UTC(year, month - 1, day);
  const guess = wall - zoneOffsetMs(wall);

  return new Date(wall - zoneOffsetMs(guess)).toISOString();
}
