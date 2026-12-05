import { ApiError } from "@/shared/api/http-client";

export const APPROVAL_LOCK_FALLBACK_SECONDS = 15 * 60;

export type ApprovalPinFailure =
  | { kind: "invalid"; attemptsRemaining: number | null }
  | { kind: "locked"; lockedUntil: number; scope: "approver" | "requester" };

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readInstant(value: unknown) {
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }

  return readNumber(value);
}

export function readApprovalPinFailure(
  error: unknown,
  now: number = Date.now(),
): ApprovalPinFailure | null {
  if (!(error instanceof ApiError) || !error.code) {
    return null;
  }

  const code = error.code;
  const isInvalid = code.endsWith("_PIN_INVALID");
  const isPinLocked = code.endsWith("_PIN_LOCKED");
  const isBlocked = code.endsWith("_APPROVAL_BLOCKED");

  if (!isInvalid && !isPinLocked && !isBlocked) {
    return null;
  }

  const details =
    typeof error.details === "object" && error.details !== null
      ? (error.details as Record<string, unknown>)
      : {};
  const attemptsRemaining = readNumber(details.attemptsRemaining);
  const retryAfterSeconds =
    readNumber(details.retryAfterSeconds) ?? error.retryAfter;
  const lockedUntil = readInstant(details.lockedUntil);

  const lockUntil = () => {
    if (retryAfterSeconds !== null && retryAfterSeconds > 0) {
      return now + Math.ceil(retryAfterSeconds) * 1000;
    }

    if (lockedUntil !== null && lockedUntil > now) {
      return lockedUntil;
    }

    return now + APPROVAL_LOCK_FALLBACK_SECONDS * 1000;
  };

  if (isPinLocked || isBlocked) {
    return {
      kind: "locked",
      lockedUntil: lockUntil(),
      scope: isBlocked ? "requester" : "approver",
    };
  }

  if (attemptsRemaining === 0 && retryAfterSeconds !== null) {
    return {
      kind: "locked",
      lockedUntil: lockUntil(),
      scope: details.scope === "requester" ? "requester" : "approver",
    };
  }

  return { kind: "invalid", attemptsRemaining };
}
