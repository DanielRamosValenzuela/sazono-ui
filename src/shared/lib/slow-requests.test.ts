import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SLOW_REQUEST_AFTER_MS,
  isServerSlow,
  subscribeSlowRequests,
  trackRequest,
} from "./slow-requests";

describe("trackRequest", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not flag a request that finishes before the threshold", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSlowRequests(listener);
    const done = trackRequest();

    vi.advanceTimersByTime(SLOW_REQUEST_AFTER_MS - 1);
    done();
    vi.advanceTimersByTime(SLOW_REQUEST_AFTER_MS);
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
    expect(isServerSlow()).toBe(false);
  });

  it("flags a slow request and clears the flag once when it ends", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSlowRequests(listener);
    const done = trackRequest();

    vi.advanceTimersByTime(SLOW_REQUEST_AFTER_MS);
    expect(isServerSlow()).toBe(true);

    done();
    done();
    unsubscribe();

    expect(isServerSlow()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("stays slow while any slow request is still pending", () => {
    const first = trackRequest();
    const second = trackRequest();

    vi.advanceTimersByTime(SLOW_REQUEST_AFTER_MS);
    first();
    expect(isServerSlow()).toBe(true);

    second();
    expect(isServerSlow()).toBe(false);
  });
});
