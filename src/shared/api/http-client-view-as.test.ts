import { beforeEach, describe, expect, it, vi } from "vitest";
import { enterViewAsTab, stubLocation } from "@/test/view-as-tab";

const fetchMock = vi.fn();

function ok() {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

async function loadClient() {
  vi.resetModules();

  return import("./http-client");
}

describe("http client in a view-as tab", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    stubLocation("");
  });

  it.each(["POST", "PATCH", "PUT", "DELETE"] as const)(
    "rejects %s with IMPERSONATION_READ_ONLY without touching the network",
    async (method) => {
      enterViewAsTab();
      const { apiRequest, ApiError } = await loadClient();

      const error = await apiRequest("/menus", { method, token: "t", body: {} }).catch(
        (caught: unknown) => caught
      );

      expect(error).toBeInstanceOf(ApiError);
      expect((error as InstanceType<typeof ApiError>).status).toBe(403);
      expect((error as InstanceType<typeof ApiError>).code).toBe("IMPERSONATION_READ_ONLY");
      expect(fetchMock).not.toHaveBeenCalled();
    }
  );

  it("lets reads through", async () => {
    enterViewAsTab();
    const { apiRequest } = await loadClient();

    await expect(apiRequest("/menus", { token: "t" })).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("lets the support session end itself, and nothing else under /support-sessions", async () => {
    enterViewAsTab();
    const { apiRequest } = await loadClient();

    await apiRequest("/support-sessions/current/end", { method: "POST", token: "t" });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await expect(
      apiRequest("/platform/support-sessions", { method: "POST", token: "t", body: {} })
    ).rejects.toMatchObject({ status: 403 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not interfere with writes in a normal tab", async () => {
    const { apiRequest } = await loadClient();

    await apiRequest("/menus", { method: "POST", token: "t", body: {} });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
