import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/http-client";
import { readPinFailure } from "./pin-failure";

const NOW = 1_000_000;

describe("readPinFailure", () => {
  it("treats a rate limit as a generic failure, not as a PIN lock", () => {
    const error = new ApiError("Demasiadas solicitudes", 429, { code: "RATE_LIMITED" }, 33);

    expect(readPinFailure(error, NOW)).toBeNull();
  });

  it("reads the lock countdown from a PIN_LOCKED response", () => {
    const error = new ApiError("PIN bloqueado", 429, { code: "PIN_LOCKED", retryAfterSeconds: 90 });

    expect(readPinFailure(error, NOW)).toEqual({ kind: "locked", lockedUntil: NOW + 90_000 });
  });

  it("locks when the last attempt is used up", () => {
    const error = new ApiError("PIN incorrecto", 401, { code: "PIN_INVALID", attemptsRemaining: 0 });

    expect(readPinFailure(error, NOW)?.kind).toBe("locked");
  });

  it("reports the attempts that remain after a wrong PIN", () => {
    const error = new ApiError("PIN incorrecto", 401, { code: "PIN_INVALID", attemptsRemaining: 3 });

    expect(readPinFailure(error, NOW)).toEqual({ kind: "invalid", attemptsRemaining: 3 });
  });
});
