import { beforeEach, describe, expect, it, vi } from "vitest";
import { leadsApi } from "./leads-api";
import type { Lead } from "@/shared/types/leads";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

function makeLead(overrides: Partial<Lead>): Lead {
  return {
    leadId: "1",
    name: "Ana",
    email: "ana@example.com",
    phone: null,
    businessName: null,
    intent: "DEMO_REQUEST",
    message: null,
    status: "NEW",
    createdAt: "2026-12-01T10:00:00.000Z",
    ...overrides,
  };
}

describe("leadsApi.list", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("sends the trimmed search term as q", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [], total: 0, limit: 20, offset: 0 }));

    await leadsApi.list("tok", { q: "  bistro  ", status: "NEW", limit: 20, offset: 40 });

    const url = new URL(fetchMock.mock.calls[0][0], "http://localhost");
    expect(url.pathname).toBe("/api/backend/leads");
    expect(url.searchParams.get("q")).toBe("bistro");
    expect(url.searchParams.get("status")).toBe("NEW");
    expect(url.searchParams.get("offset")).toBe("40");
  });

  it("omits q when the search is blank", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [], total: 0, limit: 20, offset: 0 }));

    await leadsApi.list("tok", { q: "   ", limit: 20, offset: 0 });

    const url = new URL(fetchMock.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.has("q")).toBe(false);
  });

  it("filters a plain array response by q like the API does", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse([
        makeLead({ leadId: "1", name: "Ana" }),
        makeLead({ leadId: "2", name: "Luis", businessName: "Bistro Sur" }),
        makeLead({ leadId: "3", name: "Eva", email: "eva@bistro.cl" }),
      ])
    );

    const page = await leadsApi.list("tok", { q: "BISTRO", limit: 20, offset: 0 });

    expect(page.items.map((lead) => lead.leadId)).toEqual(["2", "3"]);
    expect(page.total).toBe(2);
  });
});
