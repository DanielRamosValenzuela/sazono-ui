import { beforeEach, describe, expect, it, vi } from "vitest";
import { cardTerminalsApi } from "./card-terminals-api";

describe("cardTerminalsApi.chargesForBill", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("reads every charge of the bill with a GET and no active filter", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(cardTerminalsApi.chargesForBill("tok", "branch-1", "bill-1")).resolves.toEqual([]);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/branches/branch-1/terminal-charges?billId=bill-1");
    expect(init.method ?? "GET").toBe("GET");
    expect(init.headers.Authorization).toBe("Bearer tok");
  });
});
