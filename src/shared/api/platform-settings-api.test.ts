import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./http-client";
import { HISTORY_LIMIT, platformSettingsApi } from "./platform-settings-api";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("platformSettingsApi", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("lists the settings with the bearer token", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ tableMissing: false, items: [] }));

    const result = await platformSettingsApi.list("tok");

    expect(result).toEqual({ tableMissing: false, items: [] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/platform/settings");
    expect(init.method).toBe("GET");
    expect(init.headers.Authorization).toBe("Bearer tok");
  });

  it("patches changes with the expected version and the reason", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [], warnings: [{ key: "k", code: "MIN_VERSION_RAISED" }] }));

    const result = await platformSettingsApi.update("tok", {
      changes: [
        { key: "staffApp.minVersionCode", expectedVersion: 2, value: 120 },
        { key: "mail.replyTo", expectedVersion: 1, reset: true },
      ],
      reason: "Release 1.4.2 is out",
    });

    expect(result.warnings).toEqual([{ key: "k", code: "MIN_VERSION_RAISED" }]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/platform/settings");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({
      changes: [
        { key: "staffApp.minVersionCode", expectedVersion: 2, value: 120 },
        { key: "mail.replyTo", expectedVersion: 1, reset: true },
      ],
      reason: "Release 1.4.2 is out",
    });
  });

  it("surfaces the conflict code and the current version", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          statusCode: 409,
          error: "Conflict",
          code: "SETTING_VERSION_CONFLICT",
          message: "changed",
          key: "mail.from",
          currentVersion: 5,
        },
        409
      )
    );

    const error = await platformSettingsApi
      .update("tok", { changes: [{ key: "mail.from", expectedVersion: 4, value: "x" }] })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(409);
    expect((error as ApiError).code).toBe("SETTING_VERSION_CONFLICT");
  });

  it("requests the history of one key with a bounded limit", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [] }));

    await platformSettingsApi.history("tok", "staffApp.minVersionCode");

    const [url] = fetchMock.mock.calls[0];
    expect(url).toBe(
      `/api/backend/platform/settings/history?key=staffApp.minVersionCode&limit=${HISTORY_LIMIT}`
    );
    expect(HISTORY_LIMIT).toBeLessThanOrEqual(50);
  });

  it("encodes the history key", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [] }));

    await platformSettingsApi.history("tok", "a b&c");

    expect(fetchMock.mock.calls[0][0]).toContain("key=a+b%26c");
  });

  it("reads the system status", async () => {
    const status = {
      generatedAt: "2026-12-08T10:00:00.000Z",
      nodeEnv: "production",
      checks: [{ id: "mail.apiKey", group: "mail", level: "ok" }],
    };
    fetchMock.mockResolvedValue(jsonResponse(status));

    expect(await platformSettingsApi.systemStatus("tok")).toEqual(status);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/backend/platform/system-status");
  });
});
