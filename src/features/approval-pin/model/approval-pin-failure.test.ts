import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/http-client";
import { readApprovalPinFailure } from "./approval-pin-failure";

const NOW = 5_000;

describe("readApprovalPinFailure", () => {
  it("reports the wait as a requester block when the backend says so", () => {
    const error = new ApiError("PIN inválido.", 403, {
      code: "REFUND_PIN_INVALID",
      attemptsRemaining: 0,
      retryAfterSeconds: 847,
      scope: "requester",
    });

    expect(readApprovalPinFailure(error, NOW)).toEqual({
      kind: "locked",
      lockedUntil: NOW + 847_000,
      scope: "requester",
    });
  });

  it("keeps the approver scope when only the approver PIN is exhausted", () => {
    const error = new ApiError("PIN inválido.", 403, {
      code: "DISCOUNT_PIN_INVALID",
      attemptsRemaining: 0,
      retryAfterSeconds: 900,
    });

    expect(readApprovalPinFailure(error, NOW)).toEqual({
      kind: "locked",
      lockedUntil: NOW + 900_000,
      scope: "approver",
    });
  });

  it("counts the attempts left after a wrong PIN", () => {
    const error = new ApiError("PIN inválido.", 403, {
      code: "REFUND_PIN_INVALID",
      attemptsRemaining: 2,
    });

    expect(readApprovalPinFailure(error, NOW)).toEqual({ kind: "invalid", attemptsRemaining: 2 });
  });
});
