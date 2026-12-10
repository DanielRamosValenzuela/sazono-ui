import { ApiError, isApiTimeout } from "@/shared/api/http-client";
import type { RestaurantStaffMember } from "@/shared/types/analytics";

export const ACCESS_RESET_REASON_MIN = 10;
export const ACCESS_RESET_REASON_MAX = 500;
export const ACCESS_RESET_EMAIL_MAX = 254;

export type AccessResetErrorKey =
  | "identityShared"
  | "inactive"
  | "emailMismatch"
  | "notFound"
  | "passwordRejected"
  | "validation"
  | "rateLimited"
  | "timeout";

const ERROR_KEY_BY_CODE: Record<string, AccessResetErrorKey> = {
  STAFF_IDENTITY_SHARED: "identityShared",
  STAFF_RESET_USER_INACTIVE: "inactive",
  STAFF_RESET_EMAIL_MISMATCH: "emailMismatch",
  STAFF_USER_NOT_FOUND: "notFound",
  PASSWORD_REJECTED: "passwordRejected",
  VALIDATION_FAILED: "validation",
  RATE_LIMITED: "rateLimited",
};

export function accessResetErrorKey(error: unknown): AccessResetErrorKey | null {
  if (isApiTimeout(error)) {
    return "timeout";
  }

  if (!(error instanceof ApiError)) {
    return null;
  }

  if (error.status === 429) {
    return "rateLimited";
  }

  return (error.code && ERROR_KEY_BY_CODE[error.code]) || null;
}

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export type AccessResetFormInput = {
  reason: string;
  confirmEmail: string;
};

export function accessResetFormState(
  input: AccessResetFormInput,
  accountEmail: string | null,
) {
  const reason = input.reason.trim();
  const confirmEmail = input.confirmEmail.trim();
  const reasonValid =
    reason.length >= ACCESS_RESET_REASON_MIN &&
    reason.length <= ACCESS_RESET_REASON_MAX;
  const emailTyped = confirmEmail.length > 0;
  const emailMatches =
    accountEmail !== null &&
    emailTyped &&
    confirmEmail.length <= ACCESS_RESET_EMAIL_MAX &&
    normalizeEmail(confirmEmail) === normalizeEmail(accountEmail);

  return {
    reason,
    confirmEmail,
    reasonLength: reason.length,
    reasonValid,
    emailTyped,
    emailMatches,
    canSubmit: reasonValid && emailMatches,
  };
}

type AccessResetTarget = Pick<RestaurantStaffMember, "status" | "email">;

export function canResetStaffAccess(
  isPlatformOwner: boolean,
  member: AccessResetTarget,
) {
  return isPlatformOwner && member.status === "ACTIVE" && Boolean(member.email);
}
