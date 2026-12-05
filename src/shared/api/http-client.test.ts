import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiRequest,
  isApiTimeout,
  setUnauthorizedHandler,
} from "./http-client";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

async function catchError(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error as ApiError;
  }
  throw new Error("expected the request to fail");
}

describe("apiRequest", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    setUnauthorizedHandler(null);
    vi.useRealTimers();
  });

  it("sends JSON, bearer token and the same-origin proxy path", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));

    const result = await apiRequest<{ ok: boolean }>("/floor/tables", {
      token: "tok",
      method: "POST",
      body: { a: 1 },
    });

    expect(result).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/floor/tables");
    expect(init.method).toBe("POST");
    expect(init.body).toBe('{"a":1}');
    expect(init.headers.Authorization).toBe("Bearer tok");
    expect(init.headers["Content-Type"]).toBe("application/json");
  });

  it("maps a network failure to status 0 and NETWORK_ERROR", async () => {
    fetchMock.mockRejectedValue(new TypeError("failed"));

    const error = await catchError(apiRequest("/x"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.code).toBe("NETWORK_ERROR");
    expect(isApiTimeout(error)).toBe(false);
  });

  it("maps an elapsed timeout to status 0 flagged as timeout", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError"))
          );
        })
    );

    const pending = catchError(apiRequest("/x", { method: "POST", body: { a: 1 } }));
    await vi.advanceTimersByTimeAsync(30_000);
    const error = await pending;

    expect(error.status).toBe(0);
    expect(isApiTimeout(error)).toBe(true);
  });

  it("exposes the backend code, message and Retry-After on HTTP errors", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ code: "TABLE_BUSY", message: "Mesa ocupada" }, 409, {
        "retry-after": "7",
      })
    );

    const error = await catchError(apiRequest("/x"));

    expect(error.status).toBe(409);
    expect(error.code).toBe("TABLE_BUSY");
    expect(error.message).toBe("Mesa ocupada");
    expect(error.retryAfter).toBe(7);
  });

  it("joins validation message arrays and falls back for empty bodies", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ message: ["a requerido", "b inválido"] }, 400)
    );
    const validation = await catchError(apiRequest("/x"));
    expect(validation.message).toBe("a requerido. b inválido");

    fetchMock.mockResolvedValueOnce(new Response("boom", { status: 502 }));
    const gateway = await catchError(apiRequest("/x"));
    expect(gateway.status).toBe(502);
    expect(gateway.message).toBe("Request failed with status 502");
    expect(gateway.code).toBeNull();
  });

  describe("401 handling", () => {
    it("renews the token and replays a GET once", async () => {
      fetchMock
        .mockResolvedValueOnce(jsonResponse({ message: "expired" }, 401))
        .mockResolvedValueOnce(jsonResponse({ value: 1 }));
      const handler = vi.fn().mockResolvedValue("new-token");
      setUnauthorizedHandler(handler);

      const result = await apiRequest("/floor/tables", { token: "old" });

      expect(result).toEqual({ value: 1 });
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler.mock.calls[0][0]).toBe("old");
      expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe("Bearer new-token");
    });

    it("does not replay a POST without an idempotency key", async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({ message: "expired" }, 401));
      setUnauthorizedHandler(vi.fn().mockResolvedValue("new-token"));

      const error = await catchError(
        apiRequest("/billing/pay", { token: "old", method: "POST", body: { a: 1 } })
      );

      expect(error.status).toBe(401);
      expect(error.code).toBe("SESSION_RENEWED");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("replays a POST that carries an Idempotency-Key", async () => {
      fetchMock
        .mockResolvedValueOnce(jsonResponse({ message: "expired" }, 401))
        .mockResolvedValueOnce(jsonResponse({ paid: true }));
      setUnauthorizedHandler(vi.fn().mockResolvedValue("new-token"));

      const result = await apiRequest("/billing/pay", {
        token: "old",
        method: "POST",
        body: { a: 1 },
        headers: { "idempotency-key": "k-1" },
      });

      expect(result).toEqual({ paid: true });
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("surfaces the original 401 when the session cannot be renewed", async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({ message: "expired" }, 401));
      setUnauthorizedHandler(vi.fn().mockResolvedValue(null));

      const error = await catchError(apiRequest("/x", { token: "old" }));

      expect(error.status).toBe(401);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("never tries to renew for /auth/ paths or anonymous calls", async () => {
      const handler = vi.fn().mockResolvedValue("new-token");
      setUnauthorizedHandler(handler);
      fetchMock.mockResolvedValue(jsonResponse({ message: "bad" }, 401));

      await catchError(apiRequest("/auth/login", { token: "t", method: "POST", body: {} }));
      await catchError(apiRequest("/x"));

      expect(handler).not.toHaveBeenCalled();
    });

    it("propagates a transient renewal failure instead of the 401", async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({ message: "expired" }, 401));
      const transient = new ApiError("down", 503);
      setUnauthorizedHandler(vi.fn().mockRejectedValue(transient));

      const error = await catchError(apiRequest("/x", { token: "old" }));

      expect(error).toBe(transient);
    });
  });
});
