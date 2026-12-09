import { describe, expect, it, vi } from "vitest";
import {
  helpStateKey,
  markTourOutcome,
  readHelpState,
  readTourOutcome,
  subscribeHelpState,
  tourStateKey,
  writeHelpState,
} from "./help-state";

describe("help state", () => {
  it("keys the value by user and stores it in localStorage", () => {
    writeHelpState("user-a", "whatsnew:lastSeen", "2026-12-01");

    expect(readHelpState("user-a", "whatsnew:lastSeen")).toBe("2026-12-01");
    expect(helpStateKey("user-a", "whatsnew:lastSeen")).toBe(
      "sazono.help.user-a.whatsnew:lastSeen",
    );
    expect(window.localStorage.getItem("sazono.help.user-a.whatsnew:lastSeen")).toBe(
      "2026-12-01",
    );
  });

  it("keeps state separate per user on a shared device", () => {
    markTourOutcome("waiter-1", "menu-studio", "completed");

    expect(readTourOutcome("waiter-1", "menu-studio")).toBe("completed");
    expect(readTourOutcome("waiter-2", "menu-studio")).toBeNull();
  });

  it("ignores writes and reads without a user (signed out or viewing as someone else)", () => {
    writeHelpState(null, "flag", "1");
    writeHelpState(undefined, "flag", "1");

    expect(readHelpState(null, "flag")).toBeNull();
    expect(readHelpState(undefined, "flag")).toBeNull();
    expect(window.localStorage.length).toBe(0);
  });

  it("reads values that were already in localStorage", () => {
    window.localStorage.setItem("sazono.help.user-b.checklist:dismissed", "1");

    expect(readHelpState("user-b", "checklist:dismissed")).toBe("1");
    expect(readHelpState("user-b", "other")).toBeNull();
  });

  it("notifies subscribers on write and stops after unsubscribe", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeHelpState(listener);

    writeHelpState("user-c", "flag", "1");
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    writeHelpState("user-c", "flag", "2");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("records tour outcomes under a versioned key and rejects unknown values", () => {
    markTourOutcome("user-d", "billing", "skipped");

    expect(tourStateKey("billing")).toBe("tour:billing:v1");
    expect(readTourOutcome("user-d", "billing")).toBe("skipped");

    writeHelpState("user-d", tourStateKey("garbage"), "weird");

    expect(readTourOutcome("user-d", "garbage")).toBeNull();
  });

  it("survives a localStorage that throws", () => {
    vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    vi.spyOn(window.localStorage, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(() => writeHelpState("user-e", "flag", "1")).not.toThrow();
    expect(readHelpState("user-e", "flag")).toBe("1");
    expect(readHelpState("user-e", "never-written")).toBeNull();
  });
});
