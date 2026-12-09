import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./http-client";
import { platformTeamApi, SUPPORT_SESSIONS_LIMIT } from "./platform-team-api";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("platformTeamApi", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("lists the platform admins with the bearer token", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [] }));

    expect(await platformTeamApi.list("tok")).toEqual({ items: [] });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/platform/admins");
    expect(init.method).toBe("GET");
    expect(init.headers.Authorization).toBe("Bearer tok");
  });

  it("creates a support account and always sends the SUPPORT role", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: "a1" }, 201));

    await platformTeamApi.create("tok", {
      email: "ana@sazono.cl",
      firstName: "Ana",
      lastName: "Soto",
      password: "Temporal123!",
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/platform/admins");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      email: "ana@sazono.cl",
      firstName: "Ana",
      lastName: "Soto",
      password: "Temporal123!",
      role: "SUPPORT",
    });
  });

  it("patches one admin with only the changed fields", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: "a1" }));

    await platformTeamApi.update("tok", "a 1", { status: "DISABLED" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/platform/admins/a%201");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ status: "DISABLED" });
  });

  it("sends a role change", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: "a1" }));

    await platformTeamApi.update("tok", "a1", { role: "OWNER" });

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ role: "OWNER" });
  });

  it("asks for the recent support sessions with the maximum limit by default", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [] }));

    await platformTeamApi.listSupportSessions("tok");

    expect(fetchMock.mock.calls[0][0]).toBe(
      `/api/backend/platform/support-sessions?limit=${SUPPORT_SESSIONS_LIMIT}`
    );
    expect(SUPPORT_SESSIONS_LIMIT).toBe(50);
  });

  it("filters by restaurant and never asks for more than 50", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [] }));

    await platformTeamApi.listSupportSessions("tok", {
      restaurantId: "r1",
      limit: 500,
    });

    const url = new URL(fetchMock.mock.calls[0][0], "http://localhost");
    expect(url.pathname).toBe("/api/backend/platform/support-sessions");
    expect(url.searchParams.get("restaurantId")).toBe("r1");
    expect(url.searchParams.get("limit")).toBe("50");
  });

  it("surfaces the domain error code of a forbidden change", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          statusCode: 409,
          error: "Conflict",
          code: "PLATFORM_LAST_OWNER",
          message: "Debe quedar al menos un propietario activo.",
        },
        409
      )
    );

    const error = await platformTeamApi
      .update("tok", "a1", { role: "SUPPORT" })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(409);
    expect((error as ApiError).code).toBe("PLATFORM_LAST_OWNER");
  });
});
