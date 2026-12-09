import { describe, expect, it } from "vitest";
import { isRedactedValue, REDACTED_VALUE } from "./redacted-value";

describe("isRedactedValue", () => {
  it("recognises the placeholder the backend sends in a support session", () => {
    expect(REDACTED_VALUE).toBe("[oculto]");
    expect(isRedactedValue("[oculto]")).toBe(true);
  });

  it("does not flag real tokens, empty values or missing values", () => {
    expect(isRedactedValue("qr_9f2c1a")).toBe(false);
    expect(isRedactedValue("")).toBe(false);
    expect(isRedactedValue(null)).toBe(false);
    expect(isRedactedValue(undefined)).toBe(false);
  });
});
