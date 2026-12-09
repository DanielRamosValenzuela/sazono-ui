import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  enterViewAsTab,
  futureIso,
  handoff,
  SESSION_ID,
  storeHandoff,
  stubLocation,
} from "@/test/view-as-tab";
import {
  VIEW_AS_HANDOFF_PREFIX,
  VIEW_AS_META_KEY,
  VIEW_AS_SESSION_KEY,
} from "./view-as";

const HANDOFF_KEY = `${VIEW_AS_HANDOFF_PREFIX}${SESSION_ID}`;

async function loadViewAs() {
  vi.resetModules();
  const viewAs = await import("./view-as");
  const { consumeViewAsHandoff } = await import("./view-as-handoff");
  consumeViewAsHandoff();

  return viewAs;
}

describe("view-as handoff", () => {
  beforeEach(() => {
    stubLocation(`?viewAs=${SESSION_ID}`);
  });

  it("consumes the handoff once, moves it to sessionStorage without a refresh token and deletes the key", async () => {
    storeHandoff();
    const replaceState = stubLocation(`?viewAs=${SESSION_ID}`);
    const viewAs = await loadViewAs();

    expect(viewAs.isViewAsTab()).toBe(true);
    expect(window.localStorage.getItem(HANDOFF_KEY)).toBeNull();

    const stored = JSON.parse(window.sessionStorage.getItem(VIEW_AS_SESSION_KEY) ?? "null");
    expect(stored.state.accessToken).toBe("support-token");
    expect(stored.state.refreshToken).toBeNull();
    expect(stored.state.user).toBeNull();
    expect(stored.version).toBe(0);
    expect(window.localStorage.getItem("sazono-admin-session")).toBeNull();
    expect(replaceState).toHaveBeenCalledWith(null, "", "/es/admin");
  });

  it("a second tab opened with the same link finds nothing to consume", async () => {
    storeHandoff();
    const first = await loadViewAs();
    expect(first.isViewAsTab()).toBe(true);

    window.sessionStorage.clear();
    const second = await loadViewAs();

    expect(second.isViewAsTab()).toBe(false);
    expect(window.sessionStorage.getItem(VIEW_AS_SESSION_KEY)).toBeNull();
  });

  it("keeps the tab flagged after a reload even though the query param is gone", async () => {
    storeHandoff();
    const first = await loadViewAs();
    expect(first.isViewAsTab()).toBe(true);

    stubLocation("");
    const reloaded = await loadViewAs();

    expect(reloaded.isViewAsTab()).toBe(true);
    expect(reloaded.getViewAsMeta()?.restaurant.name).toBe("Café Central");
  });

  it("ignores an expired handoff but still deletes it", async () => {
    storeHandoff(handoff({ expiresAt: new Date(Date.now() - 1000).toISOString() }));
    const viewAs = await loadViewAs();

    expect(viewAs.isViewAsTab()).toBe(false);
    expect(window.localStorage.getItem(HANDOFF_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(VIEW_AS_SESSION_KEY)).toBeNull();
  });

  it("ignores a handoff whose session id does not match the link", async () => {
    window.localStorage.setItem(
      HANDOFF_KEY,
      JSON.stringify(handoff({ sessionId: "22222222-2222-4222-8222-222222222222" }))
    );
    const viewAs = await loadViewAs();

    expect(viewAs.isViewAsTab()).toBe(false);
  });

  it("ignores malformed handoff data", async () => {
    window.localStorage.setItem(HANDOFF_KEY, "{not json");
    const viewAs = await loadViewAs();

    expect(viewAs.isViewAsTab()).toBe(false);
    expect(window.localStorage.getItem(HANDOFF_KEY)).toBeNull();
  });

  it("is not a view-as tab without the query param or a stored flag", async () => {
    stubLocation("");
    storeHandoff();
    const viewAs = await loadViewAs();

    expect(viewAs.isViewAsTab()).toBe(false);
    expect(window.localStorage.getItem(HANDOFF_KEY)).not.toBeNull();
  });
});

describe("view-as lifecycle", () => {
  beforeEach(() => {
    stubLocation("");
  });

  it("marks the tab as ended once, persists it and notifies subscribers", async () => {
    enterViewAsTab();
    const viewAs = await import("./view-as");
    const listener = vi.fn();
    viewAs.subscribeViewAs(listener);

    viewAs.markViewAsEnded("expired");
    viewAs.markViewAsEnded("exited");

    expect(listener).toHaveBeenCalledTimes(1);
    expect(viewAs.getViewAsMeta()?.endReason).toBe("expired");
    expect(viewAs.isViewAsTab()).toBe(true);
    expect(JSON.parse(window.sessionStorage.getItem(VIEW_AS_META_KEY) ?? "{}").endedAt).toBeTruthy();
  });

  it("does nothing outside a view-as tab", async () => {
    const viewAs = await loadViewAs();
    const listener = vi.fn();
    viewAs.subscribeViewAs(listener);

    viewAs.markViewAsEnded("expired");

    expect(listener).not.toHaveBeenCalled();
    expect(viewAs.getViewAsMeta()).toBeNull();
  });

  it("reports how long the view lasted, never above the session length and at least one minute", async () => {
    const viewAs = await loadViewAs();
    const startedAt = new Date(Date.now() - 12 * 60_000).toISOString();
    const base = {
      sessionId: SESSION_ID,
      restaurant: handoff().restaurant,
      operatorFirstName: "Lucía",
      startedAt,
      endReason: null,
    };

    expect(
      viewAs.viewAsDurationMinutes({ ...base, expiresAt: futureIso(18), endedAt: new Date().toISOString() })
    ).toBe(12);
    expect(
      viewAs.viewAsDurationMinutes({
        ...base,
        expiresAt: new Date(Date.parse(startedAt) + 5 * 60_000).toISOString(),
        endedAt: new Date().toISOString(),
      })
    ).toBe(5);
    expect(
      viewAs.viewAsDurationMinutes({
        ...base,
        startedAt: new Date().toISOString(),
        expiresAt: futureIso(30),
        endedAt: new Date().toISOString(),
      })
    ).toBe(1);
  });

  it("derives the banner info from the tab flag so a profile without viewAs still gets a banner and an exit", async () => {
    const meta = enterViewAsTab();
    const viewAs = await import("./view-as");

    expect(viewAs.viewAsInfoFromMeta(meta)).toEqual({
      sessionId: SESSION_ID,
      restaurantName: "Café Central",
      operatorFirstName: "Lucía",
      expiresAt: meta.expiresAt,
      readOnly: true,
    });
    expect(viewAs.viewAsInfoFromMeta({ ...meta, endedAt: new Date().toISOString() })).toBeUndefined();
    expect(viewAs.viewAsInfoFromMeta(null)).toBeUndefined();
  });
});
