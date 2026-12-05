import type { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api/http-client";
import type { AuthResponse } from "@/shared/types/auth";

const refresh = vi.hoisted(() => vi.fn());
const toastError = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/auth-api", () => ({ authApi: { refresh } }));
vi.mock("sonner", () => ({ toast: { error: toastError } }));

import { useAdminSessionStore } from "./admin-session.store";
import {
  expireStoredSession,
  refreshStoredSession,
  renewSessionToken,
  sessionExpiredMessage,
} from "./session-manager";

function authResponse(accessToken: string, refreshToken: string): AuthResponse {
  return {
    accessToken,
    refreshToken,
    tokenType: "Bearer",
    expiresIn: "15m",
    expiresAt: "2030-01-01T00:00:00.000Z",
    user: {
      authIdentityId: "a",
      profileType: "staff",
      profileId: "p",
      email: "e@x.cl",
      firstName: "Ana",
      lastName: "Pérez",
      restaurantId: "r",
      branchRoles: [],
    },
  };
}

function seedSession(accessToken = "old-access", refreshToken: string | null = "old-refresh") {
  useAdminSessionStore.setState({
    accessToken,
    refreshToken,
    accessTokenExpiresAt: null,
    user: authResponse("x", "y").user,
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("session manager", () => {
  const onExpired = vi.fn();
  const queryClient = { clear: vi.fn() } as unknown as QueryClient;

  beforeEach(() => {
    refresh.mockReset();
    toastError.mockReset();
    onExpired.mockReset();
    vi.mocked(queryClient.clear).mockReset();
    useAdminSessionStore.getState().clearSession();
  });

  describe("renewSessionToken", () => {
    it("returns the already renewed token without calling the backend", async () => {
      seedSession("fresh-access");

      const token = await renewSessionToken("stale-access", new ApiError("m", 401), onExpired);

      expect(token).toBe("fresh-access");
      expect(refresh).not.toHaveBeenCalled();
    });

    it("refreshes once for concurrent callers and stores the new session", async () => {
      seedSession("stale-access", "old-refresh");
      const gate = deferred<AuthResponse>();
      refresh.mockReturnValue(gate.promise);

      const first = renewSessionToken("stale-access", new ApiError("m", 401), onExpired);
      const second = renewSessionToken("stale-access", new ApiError("m", 401), onExpired);
      gate.resolve(authResponse("new-access", "new-refresh"));

      expect(await first).toBe("new-access");
      expect(await second).toBe("new-access");
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(refresh).toHaveBeenCalledWith("old-refresh");
      expect(useAdminSessionStore.getState().refreshToken).toBe("new-refresh");
      expect(onExpired).not.toHaveBeenCalled();
    });

    it("allows a new refresh after the previous one settled", async () => {
      seedSession("stale-access", "r1");
      refresh.mockResolvedValueOnce(authResponse("a2", "r2"));
      await renewSessionToken("stale-access", new ApiError("m", 401), onExpired);

      refresh.mockResolvedValueOnce(authResponse("a3", "r3"));
      await renewSessionToken("a2", new ApiError("m", 401), onExpired);

      expect(refresh).toHaveBeenCalledTimes(2);
      expect(refresh).toHaveBeenLastCalledWith("r2");
    });

    it.each([
      ["network", new ApiError("m", 0)],
      ["rate limit", new ApiError("m", 429)],
      ["server error", new ApiError("m", 503)],
    ])("keeps the session and rethrows on a transient %s failure", async (_label, failure) => {
      seedSession("stale-access", "old-refresh");
      refresh.mockRejectedValue(failure);

      await expect(
        renewSessionToken("stale-access", new ApiError("m", 401), onExpired)
      ).rejects.toBe(failure);

      expect(onExpired).not.toHaveBeenCalled();
      expect(useAdminSessionStore.getState().refreshToken).toBe("old-refresh");
    });

    it("expires the session when the refresh token is rejected", async () => {
      seedSession("stale-access", "old-refresh");
      const rejection = new ApiError("m", 401);
      refresh.mockRejectedValue(rejection);

      const token = await renewSessionToken("stale-access", new ApiError("m", 401), onExpired);

      expect(token).toBeNull();
      expect(onExpired).toHaveBeenCalledWith(rejection);
    });

    it("expires immediately when there is no refresh token", async () => {
      seedSession("stale-access", null);

      const token = await renewSessionToken("stale-access", new ApiError("m", 401), onExpired);

      expect(token).toBeNull();
      expect(refresh).not.toHaveBeenCalled();
      expect(onExpired).toHaveBeenCalledTimes(1);
    });

    it("expires without refreshing when the restaurant is suspended", async () => {
      seedSession("stale-access", "old-refresh");
      const suspended = new ApiError("m", 403, { code: "RESTAURANT_INACTIVE" });

      const token = await renewSessionToken("stale-access", suspended, onExpired);

      expect(token).toBeNull();
      expect(refresh).not.toHaveBeenCalled();
      expect(onExpired).toHaveBeenCalledWith(suspended);
    });
  });

  describe("refreshStoredSession", () => {
    it("reports whether the session was renewed", async () => {
      seedSession();
      refresh.mockResolvedValueOnce(authResponse("a", "r"));
      expect(await refreshStoredSession(onExpired)).toBe(true);

      refresh.mockRejectedValueOnce(new ApiError("m", 503));
      expect(await refreshStoredSession(onExpired)).toBe(false);
      expect(onExpired).not.toHaveBeenCalled();
    });
  });

  describe("expireStoredSession", () => {
    it("clears the store and the query cache and warns once", () => {
      seedSession();

      expireStoredSession(queryClient, "Tu sesión expiró");

      expect(useAdminSessionStore.getState().accessToken).toBeNull();
      expect(useAdminSessionStore.getState().user).toBeNull();
      expect(queryClient.clear).toHaveBeenCalledTimes(1);
      expect(toastError).toHaveBeenCalledWith("Tu sesión expiró", { id: "session-expired" });
    });

    it("does nothing when there is no session", () => {
      expireStoredSession(queryClient, "Tu sesión expiró");

      expect(queryClient.clear).not.toHaveBeenCalled();
      expect(toastError).not.toHaveBeenCalled();
    });
  });

  describe("sessionExpiredMessage", () => {
    it("picks the suspended message only for RESTAURANT_INACTIVE", () => {
      const t = (key: string) => key;

      expect(sessionExpiredMessage(new ApiError("m", 403, { code: "RESTAURANT_INACTIVE" }), t)).toBe(
        "restaurantSuspended"
      );
      expect(sessionExpiredMessage(new ApiError("m", 401), t)).toBe("sessionExpired");
      expect(sessionExpiredMessage(undefined, t)).toBe("sessionExpired");
    });
  });
});
