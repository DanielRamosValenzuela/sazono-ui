import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isBlockedContentType,
  proxyResponseHeaders,
  resolveProxyPath,
} from "./backend-proxy";

describe("resolveProxyPath", () => {
  it("rejects segments that climb out of the api prefix", () => {
    const attacks: string[][] = [
      [".."],
      ["."],
      [""],
      ["..", "docs"],
      ["auth", "..", "docs"],
      ["auth", ".", "login"],
      ["auth", ""],
      ["../docs"],
      ["..\\docs"],
      ["%2e%2e"],
      ["%2e%2e%2fdocs"],
      [".%2e"],
      ["%2e."],
      ["%252e%252e"],
      ["%25252e%25252e"],
      ["%2f"],
      ["a%2fb"],
      ["%5c"],
      ["a%5cb"],
      ["%252f"],
      ["a%255cb"],
    ];

    for (const segments of attacks) {
      expect(resolveProxyPath(segments), JSON.stringify(segments)).toBeNull();
    }
  });

  it("rejects separators, query and fragment markers and control characters", () => {
    for (const segment of [
      "a/b",
      "a\\b",
      "a?cc=x",
      "a#b",
      "%3f",
      "%23",
      "a\nb",
      "a\u0000b",
      "%00",
      "%0a",
      "\u007f",
    ]) {
      expect(resolveProxyPath([segment]), JSON.stringify(segment)).toBeNull();
    }
  });

  it("rejects an empty list", () => {
    expect(resolveProxyPath([])).toBeNull();
  });

  it("accepts normal ids and nested routes", () => {
    expect(resolveProxyPath(["auth", "login"])).toBe("auth/login");
    expect(
      resolveProxyPath([
        "branches",
        "0b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d",
        "orders",
      ])
    ).toBe("branches/0b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d/orders");
    expect(resolveProxyPath(["qr", "tables", "tok_en-1.2~x", "menu"])).toBe(
      "qr/tables/tok_en-1.2~x/menu"
    );
    expect(resolveProxyPath(["print", "device", "jobs", "next"])).toBe(
      "print/device/jobs/next"
    );
  });

  it("accepts dots inside a name", () => {
    expect(resolveProxyPath(["files", "a..b", "x.pdf", "..."])).toBe(
      "files/a..b/x.pdf/..."
    );
  });

  it("re-encodes decoded segments so the backend sees the original text", () => {
    expect(resolveProxyPath(["platform", "statements", "2026 12"])).toBe(
      "platform/statements/2026%2012"
    );
    expect(resolveProxyPath(["restaurants", "by-slug", "café"])).toBe(
      "restaurants/by-slug/caf%C3%A9"
    );
    expect(resolveProxyPath(["search", "a:b@c"])).toBe("search/a%3Ab%40c");
  });

  it("keeps a literal percent sign that does not decode into an attack", () => {
    expect(resolveProxyPath(["50%"])).toBe("50%25");
    expect(resolveProxyPath(["%41"])).toBe("%2541");
  });
});

describe("isBlockedContentType", () => {
  it("blocks html, xml and svg in any casing or with parameters", () => {
    for (const type of [
      "text/html",
      "text/html; charset=utf-8",
      "TEXT/HTML",
      "application/xhtml+xml",
      "image/svg+xml",
      "image/svg+xml; charset=utf-8",
      "text/xml",
      "application/xml",
      "application/atom+xml",
    ]) {
      expect(isBlockedContentType(type), type).toBe(true);
    }
  });

  it("lets json, csv, pdf, raster images and downloads through", () => {
    for (const type of [
      "application/json",
      "application/json; charset=utf-8",
      "text/csv; charset=utf-8",
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/webp",
      "application/octet-stream",
      "text/plain",
      "",
      null,
      undefined,
    ]) {
      expect(isBlockedContentType(type), String(type)).toBe(false);
    }
  });
});

describe("proxyResponseHeaders", () => {
  it("forwards content-type, retry-after and etag", () => {
    const headers = proxyResponseHeaders(
      new Headers({
        "content-type": "application/json",
        "retry-after": "5",
        etag: 'W/"abc"',
        "set-cookie": "a=b",
        "content-disposition": "attachment",
      })
    );

    expect(headers["content-type"]).toBe("application/json");
    expect(headers["retry-after"]).toBe("5");
    expect(headers.etag).toBe('W/"abc"');
    expect(headers["set-cookie"]).toBeUndefined();
    expect(headers["content-disposition"]).toBeUndefined();
  });

  it("ignores the backend cache-control and forces private, no-store", () => {
    const headers = proxyResponseHeaders(
      new Headers({
        "content-type": "application/json",
        "cache-control": "public, max-age=31536000",
      })
    );

    expect(headers["cache-control"]).toBe("private, no-store");
  });

  it("uses the public cache-control only when the caller asks for it", () => {
    const headers = proxyResponseHeaders(
      new Headers({ "content-type": "application/json" }),
      "public, s-maxage=30"
    );

    expect(headers["cache-control"]).toBe("public, s-maxage=30");
  });

  it("adds nosniff and a locked-down content security policy", () => {
    const headers = proxyResponseHeaders(
      new Headers({ "content-type": "application/json" })
    );

    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["content-security-policy"]).toBe(
      "default-src 'none'; frame-ancestors 'none'; sandbox"
    );
  });

  it("keeps the pdf viewer working by dropping sandbox and default-src for pdf", () => {
    const headers = proxyResponseHeaders(
      new Headers({ "content-type": "application/pdf" })
    );

    expect(headers["content-security-policy"]).toBe("frame-ancestors 'none'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
  });

  it("works for responses without content-type such as 304", () => {
    const headers = proxyResponseHeaders(new Headers());

    expect(headers["content-type"]).toBeUndefined();
    expect(headers["content-security-policy"]).toContain("sandbox");
  });
});

describe("warnMissingProxySecret", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  async function load() {
    vi.resetModules();

    return import("./backend-proxy");
  }

  it("warns once in production when the secret is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { warnMissingProxySecret } = await load();

    warnMissingProxySecret(undefined);
    warnMissingProxySecret(undefined);
    warnMissingProxySecret(undefined);

    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0][0])).toContain("BACKEND_PROXY_SECRET");
    expect(String(error.mock.calls[0][0])).toContain("cupo compartido");
  });

  it("stays quiet when the secret is set", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { warnMissingProxySecret } = await load();

    warnMissingProxySecret("s".repeat(32));

    expect(error).not.toHaveBeenCalled();
  });

  it("stays quiet outside production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { warnMissingProxySecret } = await load();

    warnMissingProxySecret(undefined);

    expect(error).not.toHaveBeenCalled();
  });

  it("never throws", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { warnMissingProxySecret } = await load();

    expect(() => warnMissingProxySecret(undefined)).not.toThrow();
  });
});
