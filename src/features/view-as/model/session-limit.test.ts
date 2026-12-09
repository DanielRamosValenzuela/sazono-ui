import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/http-client";
import { isSessionLimitError } from "./session-limit";

describe("isSessionLimitError", () => {
  it("recognizes the domain code of the session limit", () => {
    expect(
      isSessionLimitError(new ApiError("limit", 409, { code: "SUPPORT_SESSION_LIMIT" })),
    ).toBe(true);
  });

  it("ignores other errors", () => {
    expect(isSessionLimitError(new ApiError("x", 409, { code: "OTHER" }))).toBe(false);
    expect(isSessionLimitError(new Error("boom"))).toBe(false);
    expect(isSessionLimitError(null)).toBe(false);
  });
});
