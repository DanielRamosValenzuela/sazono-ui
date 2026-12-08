import { beforeEach, describe, expect, it, vi } from "vitest";
import { RESTAURANTS_PAGE_LIMIT, adminApi } from "./admin-api";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("adminApi.listRestaurants", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("always asks for a page so the API returns the total", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ items: [], total: 0, limit: RESTAURANTS_PAGE_LIMIT, offset: 0 })
    );

    await adminApi.listRestaurants("tok");

    const url = new URL(fetchMock.mock.calls[0][0], "http://localhost");
    expect(url.pathname).toBe("/api/backend/restaurants");
    expect(url.searchParams.get("limit")).toBe(String(RESTAURANTS_PAGE_LIMIT));
    expect(url.searchParams.has("q")).toBe(false);
    expect(url.searchParams.has("status")).toBe(false);
  });

  it("sends the search term as q and the status filter", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ items: [{ restaurantId: "r1" }], total: 7, limit: 200, offset: 0 })
    );

    const page = await adminApi.listRestaurants("tok", {
      q: " sazono ",
      status: "INACTIVE",
    });

    const url = new URL(fetchMock.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.get("q")).toBe("sazono");
    expect(url.searchParams.get("status")).toBe("INACTIVE");
    expect(page.total).toBe(7);
    expect(page.items).toHaveLength(1);
  });

  it("accepts a plain array response", async () => {
    fetchMock.mockResolvedValue(jsonResponse([{ restaurantId: "r1" }, { restaurantId: "r2" }]));

    const page = await adminApi.listRestaurants("tok");

    expect(page.total).toBe(2);
    expect(page.items).toHaveLength(2);
  });
});
