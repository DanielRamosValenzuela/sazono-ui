import { describe, expect, it, vi } from "vitest";
import { forgetLastBillId, readLastBillId, rememberLastBillId } from "./last-bill";

describe("last bill memory", () => {
  it("returns null when nothing was stored", () => {
    expect(readLastBillId("tok-a")).toBeNull();
  });

  it("stores one bill per table token", () => {
    rememberLastBillId("tok-a", "bill-1");
    rememberLastBillId("tok-b", "bill-2");

    expect(readLastBillId("tok-a")).toBe("bill-1");
    expect(readLastBillId("tok-b")).toBe("bill-2");
  });

  it("overwrites and forgets", () => {
    rememberLastBillId("tok-a", "bill-1");
    rememberLastBillId("tok-a", "bill-3");
    expect(readLastBillId("tok-a")).toBe("bill-3");

    forgetLastBillId("tok-a");
    expect(readLastBillId("tok-a")).toBeNull();
  });

  it("never throws when storage is blocked", () => {
    vi.spyOn(globalThis.localStorage, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(globalThis.localStorage, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    vi.spyOn(globalThis.localStorage, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(() => rememberLastBillId("t", "b")).not.toThrow();
    expect(() => forgetLastBillId("t")).not.toThrow();
    expect(readLastBillId("t")).toBeNull();
  });
});
