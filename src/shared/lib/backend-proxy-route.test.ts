import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const API_BASE = "https://api.example.com/api/v1";

async function loadRoute() {
  vi.resetModules();

  return import("@/app/api/backend/[...path]/route");
}

function call(
  route: Awaited<ReturnType<typeof loadRoute>>,
  path: string[],
  init: { method?: string; headers?: Record<string, string>; search?: string } = {}
) {
  const url = `http://localhost:3000/api/backend/${path.join("/")}${init.search ?? ""}`;
  const request = new NextRequest(url, {
    method: init.method ?? "GET",
    headers: init.headers,
  });
  const context = { params: Promise.resolve({ path }) };

  return route.GET(request, context);
}

function stubUpstream(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

beforeEach(() => {
  vi.stubEnv("API_BASE_URL", API_BASE);
  vi.stubEnv("BACKEND_PROXY_SECRET", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("proxy path validation", () => {
  it("answers 400 and never calls the backend for traversal attempts", async () => {
    const fetchMock = stubUpstream(new Response("{}"));
    const route = await loadRoute();
    const attacks: string[][] = [
      [".."],
      ["..", "docs"],
      ["a", "..", "docs"],
      ["../docs"],
      ["..%2fdocs"],
      ["%2e%2e", "docs"],
      ["%2e%2e%2fdocs"],
      ["a%5c..%5cdocs"],
      ["x?y=1"],
      ["x#y"],
      [""],
    ];

    for (const path of attacks) {
      const response = await call(route, path);

      expect(response.status, JSON.stringify(path)).toBe(400);
      expect(await response.json()).toMatchObject({ code: "INVALID_PROXY_PATH" });
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    }

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards legitimate ids, nested routes and the query string", async () => {
    const fetchMock = stubUpstream(
      Response.json({ ok: true }, { headers: { "content-type": "application/json" } })
    );
    const route = await loadRoute();

    const response = await call(
      route,
      ["branches", "0b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d", "orders"],
      { search: "?status=OPEN&page=2" }
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_BASE}/branches/0b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d/orders?status=OPEN&page=2`
    );
  });
});

describe("proxy response hardening", () => {
  it("forces private, no-store even if the backend asks for caching", async () => {
    stubUpstream(
      Response.json(
        { ok: true },
        { headers: { "cache-control": "public, max-age=86400" } }
      )
    );
    const route = await loadRoute();

    const response = await call(route, ["restaurants"], {
      headers: { authorization: "Bearer token" },
    });

    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("content-security-policy")).toBe(
      "default-src 'none'; frame-ancestors 'none'; sandbox"
    );
  });

  it("keeps the short public cache for the anonymous qr menu only", async () => {
    stubUpstream(Response.json({ items: [] }));
    const route = await loadRoute();

    const anonymous = await call(route, ["qr", "tables", "abc", "menu"]);

    expect(anonymous.headers.get("cache-control")).toBe(
      "public, s-maxage=30, stale-while-revalidate=60"
    );

    stubUpstream(Response.json({ items: [] }));

    const withToken = await call(route, ["qr", "tables", "abc", "menu"], {
      headers: { authorization: "Bearer token" },
    });

    expect(withToken.headers.get("cache-control")).toBe("private, no-store");

    stubUpstream(Response.json({ ok: true }));

    const otherPublic = await call(route, ["qr", "tables", "abc", "bill"]);

    expect(otherPublic.headers.get("cache-control")).toBe("private, no-store");
  });

  it("does not break csv downloads", async () => {
    stubUpstream(
      new Response("a,b\n1,2\n", {
        headers: { "content-type": "text/csv; charset=utf-8" },
      })
    );
    const route = await loadRoute();

    const response = await call(route, ["reports", "branches", "b1", "sales"], {
      headers: { authorization: "Bearer token" },
      search: "?format=csv",
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(await response.text()).toBe("a,b\n1,2\n");
  });

  it("does not break pdf downloads and keeps them viewable", async () => {
    stubUpstream(
      new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46]), {
        headers: { "content-type": "application/pdf" },
      })
    );
    const route = await loadRoute();

    const response = await call(route, ["tax-documents", "d1", "pdf"], {
      headers: { authorization: "Bearer token" },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-security-policy")).toBe(
      "frame-ancestors 'none'"
    );
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect((await response.arrayBuffer()).byteLength).toBe(4);
  });

  it("does not break raster images", async () => {
    stubUpstream(
      new Response(new Uint8Array([1, 2, 3]), {
        headers: { "content-type": "image/png" },
      })
    );
    const route = await loadRoute();

    const response = await call(route, ["images", "x"]);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
  });

  it("answers 502 instead of passing html or svg through", async () => {
    const route = await loadRoute();

    for (const type of [
      "text/html; charset=utf-8",
      "image/svg+xml",
      "application/xhtml+xml",
    ]) {
      stubUpstream(
        new Response("<script>alert(1)</script>", {
          status: 200,
          headers: { "content-type": type },
        })
      );

      const response = await call(route, ["anything"]);
      const body = await response.text();

      expect(response.status, type).toBe(502);
      expect(response.headers.get("content-type")).toContain("application/json");
      expect(body).not.toContain("script");
      expect(JSON.parse(body)).toMatchObject({ code: "UPSTREAM_INVALID_RESPONSE" });
    }
  });

  it("also replaces an html error page from the platform edge", async () => {
    stubUpstream(
      new Response("<html>Bad gateway</html>", {
        status: 503,
        headers: { "content-type": "text/html" },
      })
    );
    const route = await loadRoute();

    const response = await call(route, ["restaurants"]);

    expect(response.status).toBe(502);
  });

  it("answers 304 without a body and with the hardened headers", async () => {
    stubUpstream(new Response(null, { status: 304, headers: { etag: '"v1"' } }));
    const route = await loadRoute();

    const response = await call(route, ["qr", "tables", "abc", "menu"], {
      headers: { "if-none-match": '"v1"' },
    });

    expect(response.status).toBe(304);
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("hardens the proxy's own errors too", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("boom")));
    const route = await loadRoute();

    const response = await call(route, ["restaurants"]);

    expect(response.status).toBe(502);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });
});

describe("proxy secret warning", () => {
  it("logs one error on first use in production without the secret", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    stubUpstream(Response.json({ ok: true }));
    const route = await loadRoute();

    const first = await call(route, ["restaurants"]);
    stubUpstream(Response.json({ ok: true }));
    const second = await call(route, ["restaurants"]);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0][0])).toContain("BACKEND_PROXY_SECRET");
  });

  it("does not log when the secret is set", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("BACKEND_PROXY_SECRET", "s".repeat(32));
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    stubUpstream(Response.json({ ok: true }));
    const route = await loadRoute();

    await call(route, ["restaurants"], {
      headers: { "x-forwarded-for": "203.0.113.9" },
    });

    expect(error).not.toHaveBeenCalled();
  });
});
