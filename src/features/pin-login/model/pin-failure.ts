import { ApiError } from "@/shared/api/http-client";

export const DEFAULT_PIN_LOCK_SECONDS = 15 * 60;

export type PinFailure =
  | { kind: "locked"; lockedUntil: number }
  | { kind: "invalid"; attemptsRemaining: number | null };

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readInstant(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }

  return null;
}

export function readPinFailure(
  error: unknown,
  now: number = Date.now(),
): PinFailure | null {
  if (!(error instanceof ApiError)) {
    return null;
  }

  const details =
    typeof error.details === "object" && error.details !== null
      ? (error.details as Record<string, unknown>)
      : {};
  const attemptsRemaining = readNumber(details.attemptsRemaining);
  const retryAfterSeconds = readNumber(details.retryAfterSeconds);
  const lockedUntil = readInstant(details.lockedUntil);
  const isLocked =
    error.code === "PIN_LOCKED" ||
    (error.status === 429 && error.code !== "RATE_LIMITED") ||
    (error.code === "PIN_INVALID" && attemptsRemaining === 0) ||
    (!error.code && /bloqueado/i.test(error.message));

  if (isLocked) {
    const seconds = retryAfterSeconds ?? error.retryAfter;

    return {
      kind: "locked",
      lockedUntil:
        seconds === null && lockedUntil !== null && lockedUntil > now
          ? lockedUntil
          : now + Math.max(1, seconds ?? DEFAULT_PIN_LOCK_SECONDS) * 1000,
    };
  }

  if (error.code === "PIN_INVALID") {
    return { kind: "invalid", attemptsRemaining };
  }

  return null;
}
