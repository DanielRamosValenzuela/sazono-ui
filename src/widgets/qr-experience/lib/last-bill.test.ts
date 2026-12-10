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

  it("stores the bill with a timestamp", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T12:00:00Z"));

    try {
      rememberLastBillId("tok-a", "bill-1");

      expect(
        JSON.parse(globalThis.localStorage.getItem("sazono-qr-last-bill:tok-a")!)
      ).toEqual({ billId: "bill-1", savedAt: Date.parse("2026-12-10T12:00:00Z") });
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the bill for 24 hours and then forgets it", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T12:00:00Z"));

    try {
      rememberLastBillId("tok-a", "bill-1");

      vi.setSystemTime(new Date("2026-12-11T11:59:59Z"));
      expect(readLastBillId("tok-a")).toBe("bill-1");

      vi.setSystemTime(new Date("2026-12-11T12:00:00Z"));
      expect(readLastBillId("tok-a")).toBe("bill-1");

      vi.setSystemTime(new Date("2026-12-11T12:00:01Z"));
      expect(readLastBillId("tok-a")).toBeNull();
      expect(
        globalThis.localStorage.getItem("sazono-qr-last-bill:tok-a")
      ).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("treats old values without a timestamp as expired and deletes them", () => {
    globalThis.localStorage.setItem("sazono-qr-last-bill:tok-a", "bill-legacy");
    globalThis.localStorage.setItem("sazono-qr-last-bill:tok-b", "12345");

    expect(readLastBillId("tok-a")).toBeNull();
    expect(readLastBillId("tok-b")).toBeNull();
    expect(globalThis.localStorage.getItem("sazono-qr-last-bill:tok-a")).toBeNull();
    expect(globalThis.localStorage.getItem("sazono-qr-last-bill:tok-b")).toBeNull();
  });

  it("discards malformed or tampered values", () => {
    for (const raw of [
      "{",
      "null",
      "[]",
      JSON.stringify({ billId: "b" }),
      JSON.stringify({ billId: 7, savedAt: Date.now() }),
      JSON.stringify({ billId: "b", savedAt: "now" }),
      JSON.stringify({ billId: "b", savedAt: Date.now() + 60_000 }),
    ]) {
      globalThis.localStorage.setItem("sazono-qr-last-bill:tok-a", raw);

      expect(readLastBillId("tok-a"), raw).toBeNull();
      expect(
        globalThis.localStorage.getItem("sazono-qr-last-bill:tok-a"),
        raw
      ).toBeNull();
    }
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
