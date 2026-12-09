import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./http-client";
import { supportSessionsApi } from "./support-sessions-api";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("supportSessionsApi.end", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("posts to the platform end route of that session with the bearer token and no body", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ sessionId: "s 1", endedAt: "2026-12-09T10:00:00Z" }));

    const result = await supportSessionsApi.end("tok", "s 1");

    expect(result).toEqual({ sessionId: "s 1", endedAt: "2026-12-09T10:00:00Z" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/platform/support-sessions/s%201/end");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer tok");
    expect(init.body).toBeUndefined();
  });

  it("surfaces the domain error code when the session no longer exists", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          statusCode: 404,
          error: "Not Found",
          code: "SUPPORT_SESSION_NOT_FOUND",
          message: "No encontramos esa sesión.",
        },
        404
      )
    );

    const error = await supportSessionsApi.end("tok", "gone").catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
    expect((error as ApiError).code).toBe("SUPPORT_SESSION_NOT_FOUND");
  });

  it("reports a non-owner as PLATFORM_OWNER_REQUIRED", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          statusCode: 403,
          error: "Forbidden",
          code: "PLATFORM_OWNER_REQUIRED",
          message: "Solo un propietario puede hacerlo.",
        },
        403
      )
    );

    const error = await supportSessionsApi.end("tok", "s1").catch((caught: unknown) => caught);

    expect((error as ApiError).code).toBe("PLATFORM_OWNER_REQUIRED");
  });
});

describe("supportSessionsApi.listMine", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("asks only for the caller's own sessions and never sends an operator filter", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [] }));

    expect(await supportSessionsApi.listMine("tok")).toEqual({ items: [] });

    const [url, init] = fetchMock.mock.calls[0];
    const parsed = new URL(url, "http://localhost");
    expect(parsed.pathname).toBe("/api/backend/platform/support-sessions/mine");
    expect([...parsed.searchParams.keys()]).toEqual(["limit"]);
    expect(parsed.searchParams.get("limit")).toBe("50");
    expect(init.method).toBe("GET");
    expect(init.headers.Authorization).toBe("Bearer tok");
  });
});
