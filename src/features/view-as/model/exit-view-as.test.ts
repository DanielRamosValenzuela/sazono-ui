import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { enterViewAsTab, handoff, stubLocation } from "@/test/view-as-tab";

const fetchMock = vi.fn();
const closeMock = vi.fn();

function seedSupportSession() {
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
}

async function loadExit() {
  vi.resetModules();
  const [{ exitViewAs }, { useAdminSessionStore }, viewAs] = await Promise.all([
    import("./exit-view-as"),
    import("@/features/admin-session/model/admin-session.store"),
    import("@/shared/lib/view-as"),
  ]);

  return { exitViewAs, useAdminSessionStore, viewAs };
}

describe("exiting a view-as tab", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    closeMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("close", closeMock);
    stubLocation("");
    enterViewAsTab();
    seedSupportSession();
  });

  it("ends the session on the server with the support token, flags the tab as exited and wipes the token", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ sessionId: "s", endedAt: new Date().toISOString() }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    const { exitViewAs, useAdminSessionStore, viewAs } = await loadExit();
    const queryClient = new QueryClient();
    queryClient.setQueryData(["restaurant"], { name: "Café" });

    await exitViewAs(queryClient);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/support-sessions/current/end");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer support-token");
    expect(viewAs.getViewAsMeta()?.endReason).toBe("exited");
    expect(useAdminSessionStore.getState().accessToken).toBeNull();
    expect(window.sessionStorage.getItem("sazono-view-as-session")).not.toContain("support-token");
    expect(queryClient.getQueryData(["restaurant"])).toBeUndefined();
    expect(closeMock).toHaveBeenCalledTimes(1);
  });

  it("still ends the view locally when the server call fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    const { exitViewAs, useAdminSessionStore, viewAs } = await loadExit();

    await exitViewAs(new QueryClient());

    expect(viewAs.getViewAsMeta()?.endedAt).toBeTruthy();
    expect(useAdminSessionStore.getState().accessToken).toBeNull();
    expect(closeMock).toHaveBeenCalledTimes(1);
  });

  it("does not call the server without a token", async () => {
    window.sessionStorage.removeItem("sazono-view-as-session");
    const { exitViewAs, viewAs } = await loadExit();

    await exitViewAs(new QueryClient());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(viewAs.getViewAsMeta()?.endReason).toBe("exited");
  });
});
