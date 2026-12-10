import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/http-client";
import {
  ACCESS_RESET_REASON_MAX,
  ACCESS_RESET_REASON_MIN,
  accessResetErrorKey,
  accessResetFormState,
  canResetStaffAccess,
} from "./staff-access-reset";

const EMAIL = "Ana@CasaSur.cl";
const REASON = "Perdió su correo y la verificamos por videollamada";

function apiError(status: number, code: string | null) {
  return new ApiError("boom", status, code ? { code } : {});
}

describe("accessResetFormState", () => {
  it("accepts a reason of 10 to 500 characters once trimmed", () => {
    const valid = (reason: string) =>
      accessResetFormState({ reason, confirmEmail: EMAIL }, EMAIL).reasonValid;

    expect(valid("a".repeat(ACCESS_RESET_REASON_MIN - 1))).toBe(false);
    expect(valid("a".repeat(ACCESS_RESET_REASON_MIN))).toBe(true);
    expect(valid("a".repeat(ACCESS_RESET_REASON_MAX))).toBe(true);
    expect(valid("a".repeat(ACCESS_RESET_REASON_MAX + 1))).toBe(false);
    expect(valid(`   ${"a".repeat(ACCESS_RESET_REASON_MIN - 1)}   `)).toBe(false);
    expect(valid(`  ${"a".repeat(ACCESS_RESET_REASON_MIN)}  `)).toBe(true);
  });

  it("sends the reason and the email trimmed, with the counter on the trimmed text", () => {
    const state = accessResetFormState(
      { reason: `  ${REASON}  `, confirmEmail: `  ${EMAIL}  ` },
      EMAIL,
    );

    expect(state.reason).toBe(REASON);
    expect(state.reasonLength).toBe(REASON.length);
    expect(state.confirmEmail).toBe(EMAIL);
  });

  it("matches the typed email without caring about case or surrounding spaces", () => {
    const matches = (typed: string, account: string | null = EMAIL) =>
      accessResetFormState({ reason: REASON, confirmEmail: typed }, account)
        .emailMatches;

    expect(matches("ana@casasur.cl")).toBe(true);
    expect(matches("  ANA@CASASUR.CL ")).toBe(true);
    expect(matches("ana@casasur.com")).toBe(false);
    expect(matches("ana@casasur")).toBe(false);
    expect(matches("")).toBe(false);
    expect(matches("   ")).toBe(false);
    expect(matches("ana@casasur.cl", null)).toBe(false);
  });

  it("enables the button only when both the reason and the email are right", () => {
    const can = (reason: string, confirmEmail: string) =>
      accessResetFormState({ reason, confirmEmail }, EMAIL).canSubmit;

    expect(can(REASON, EMAIL)).toBe(true);
    expect(can("corto", EMAIL)).toBe(false);
    expect(can(REASON, "otra@persona.cl")).toBe(false);
    expect(can("", "")).toBe(false);
  });

  it("flags that an email was typed so the hint can say it does not match yet", () => {
    expect(accessResetFormState({ reason: "", confirmEmail: "" }, EMAIL).emailTyped).toBe(
      false,
    );
    expect(accessResetFormState({ reason: "", confirmEmail: "a" }, EMAIL).emailTyped).toBe(
      true,
    );
  });
});

describe("accessResetErrorKey", () => {
  it.each([
    [409, "STAFF_IDENTITY_SHARED", "identityShared"],
    [409, "STAFF_RESET_USER_INACTIVE", "inactive"],
    [400, "STAFF_RESET_EMAIL_MISMATCH", "emailMismatch"],
    [404, "STAFF_USER_NOT_FOUND", "notFound"],
    [400, "PASSWORD_REJECTED", "passwordRejected"],
    [400, "VALIDATION_FAILED", "validation"],
    [429, "RATE_LIMITED", "rateLimited"],
  ])("maps %s %s to %s", (status, code, key) => {
    expect(accessResetErrorKey(apiError(status, code))).toBe(key);
  });

  it("treats any 429 as the rate limit even without a code", () => {
    expect(accessResetErrorKey(apiError(429, null))).toBe("rateLimited");
  });

  it("maps a slow connection to the timeout message", () => {
    expect(
      accessResetErrorKey(new ApiError("slow", 0, { timeout: true })),
    ).toBe("timeout");
  });

  it("leaves the generic and shared codes to the common error translator", () => {
    expect(accessResetErrorKey(apiError(403, "PLATFORM_OWNER_REQUIRED"))).toBeNull();
    expect(accessResetErrorKey(apiError(500, null))).toBeNull();
    expect(accessResetErrorKey(new Error("x"))).toBeNull();
    expect(accessResetErrorKey(null)).toBeNull();
  });
});

describe("canResetStaffAccess", () => {
  const active = { status: "ACTIVE", email: "ana@casasur.cl" } as const;

  it("is only for platform owners", () => {
    expect(canResetStaffAccess(true, active)).toBe(true);
    expect(canResetStaffAccess(false, active)).toBe(false);
  });

  it("is only for active people with an email on the account", () => {
    expect(canResetStaffAccess(true, { ...active, status: "INVITED" })).toBe(false);
    expect(canResetStaffAccess(true, { ...active, status: "DISABLED" })).toBe(false);
    expect(canResetStaffAccess(true, { ...active, email: null })).toBe(false);
    expect(canResetStaffAccess(true, { ...active, email: "" })).toBe(false);
  });
});
