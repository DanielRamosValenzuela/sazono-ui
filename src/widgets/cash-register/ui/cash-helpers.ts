import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { formatAppDateTime } from "@/shared/lib/format";
import type { CashSession } from "@/shared/types/cash";
export { newIdempotencyKey } from "@/shared/lib/idempotency";

export const DENOMINATIONS = [20000, 10000, 5000, 2000, 1000, 500, 100, 50, 10];

export function digitsOnly(value: string) {
  return value
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, 10);
}

export function errorMessage(error: unknown, fallback: string) {
  return apiErrorMessage(error, fallback);
}

export function formatDateTime(value: string, locale: string) {
  return formatAppDateTime(value, locale, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function sumDenominations(counts: Record<string, number>) {
  return Object.entries(counts).reduce(
    (total, [value, count]) => total + Number(value) * count,
    0,
  );
}

export function openSessionsFirst(sessions: CashSession[]) {
  return [...sessions].sort(
    (left, right) =>
      Number(right.status === "OPEN") - Number(left.status === "OPEN"),
  );
}
