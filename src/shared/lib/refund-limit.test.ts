import { describe, expect, it } from "vitest";
import { isRefundLimitLoosened } from "./refund-limit";

describe("isRefundLimitLoosened", () => {
  it("is loosened when the cashier gets a cap where every refund asked for a PIN", () => {
    expect(isRefundLimitLoosened(null, 50000)).toBe(true);
  });

  it("is loosened when the cap goes up", () => {
    expect(isRefundLimitLoosened(10000, 50000)).toBe(true);
    expect(isRefundLimitLoosened(0, 1)).toBe(true);
  });

  it("is not loosened when the cap goes down", () => {
    expect(isRefundLimitLoosened(50000, 10000)).toBe(false);
  });

  it("is not loosened when an empty limit means always asking for a PIN", () => {
    expect(isRefundLimitLoosened(50000, null)).toBe(false);
    expect(isRefundLimitLoosened(0, null)).toBe(false);
    expect(isRefundLimitLoosened(null, null)).toBe(false);
  });

  it("treats an empty limit and a zero cap as the same thing", () => {
    expect(isRefundLimitLoosened(null, 0)).toBe(false);
    expect(isRefundLimitLoosened(0, 0)).toBe(false);
  });

  it("is not loosened when nothing changes", () => {
    expect(isRefundLimitLoosened(10000, 10000)).toBe(false);
  });
});
