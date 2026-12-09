import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  enterViewAsTab,
  handoff,
  storeHandoff,
  stubLocation,
} from "@/test/view-as-tab";

const toastError = vi.hoisted(() => vi.fn());

vi.mock("sonner", () => ({ toast: { error: toastError } }));

async function loadManager() {
  vi.resetModules();
  const [{ expireStoredSession }, { useAdminSessionStore }, viewAs] =
    await Promise.all([
      import("./session-manager"),
      import("./admin-session.store"),
      import("@/shared/lib/view-as"),
    ]);

  return { expireStoredSession, useAdminSessionStore, viewAs };
}

describe("expiring a view-as session", () => {
  beforeEach(() => {
    toastError.mockReset();
    stubLocation("");
  });

  it("clears the session, flags the view as ended and shows no toast", async () => {
    enterViewAsTab();
    window.sessionStorage.setItem(
      "sazono-view-as-session",
      JSON.stringify({
        state: {
          accessToken: "support-token",
          accessTokenExpiresAt: handoff().expiresAt,
          refreshToken: null,
          user: null,
        },
        version: 0,
      })
    );
    const { expireStoredSession, useAdminSessionStore, viewAs } = await loadManager();
    const queryClient = new QueryClient();
    queryClient.setQueryData(["session", "me"], { id: 1 });
    expect(useAdminSessionStore.getState().accessToken).toBe("support-token");

    expireStoredSession(queryClient, "Tu sesión venció");

    expect(viewAs.getViewAsMeta()?.endedAt).toBeTruthy();
    expect(viewAs.getViewAsMeta()?.endReason).toBe("expired");
    expect(useAdminSessionStore.getState().accessToken).toBeNull();
    expect(queryClient.getQueryData(["session", "me"])).toBeUndefined();
    expect(toastError).not.toHaveBeenCalled();
    expect(window.localStorage.getItem("sazono-admin-session")).toBeNull();
  });

  it("never falls back to the platform session stored in localStorage", async () => {
    window.localStorage.setItem(
      "sazono-admin-session",
      JSON.stringify({
        state: {
          accessToken: "platform-token",
          accessTokenExpiresAt: handoff().expiresAt,
          refreshToken: "platform-refresh",
          user: null,
        },
        version: 0,
      })
    );
    storeHandoff();
    stubLocation(`?viewAs=${handoff().sessionId}`);
    const { useAdminSessionStore } = await loadManager();

    expect(useAdminSessionStore.getState().accessToken).toBe("support-token");
    expect(useAdminSessionStore.getState().refreshToken).toBeNull();
    expect(window.localStorage.getItem("sazono-admin-session")).toContain("platform-token");
  });

  it("keeps the old behaviour of a toast and a cleared session outside view-as", async () => {
    window.localStorage.setItem(
      "sazono-admin-session",
      JSON.stringify({
        state: {
          accessToken: "tok",
          accessTokenExpiresAt: handoff().expiresAt,
          refreshToken: "ref",
          user: null,
        },
        version: 0,
      })
    );
    const { expireStoredSession, useAdminSessionStore, viewAs } = await loadManager();

    expireStoredSession(new QueryClient(), "Tu sesión venció");

    expect(toastError).toHaveBeenCalledWith("Tu sesión venció", { id: "session-expired" });
    expect(useAdminSessionStore.getState().accessToken).toBeNull();
    expect(viewAs.getViewAsMeta()).toBeNull();
  });
});
