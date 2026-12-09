import type { QueryClient } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { toast } from "sonner";
import { authApi } from "@/shared/api/auth-api";
import { ApiError } from "@/shared/api/http-client";
import { getApiErrorCode } from "@/shared/lib/api-error-code";
import { isViewAsTab, markViewAsEnded } from "@/shared/lib/view-as";
import { useAdminSessionStore } from "./admin-session.store";

const SESSION_REFRESH_MARGIN_MS = 60_000;

export function isRestaurantInactiveError(error: unknown) {
  return getApiErrorCode(error) === "RESTAURANT_INACTIVE";
}

export function isAccountDisabledError(error: unknown) {
  return getApiErrorCode(error) === "ACCOUNT_DISABLED";
}

function isTerminalAccountError(error: unknown) {
  return isRestaurantInactiveError(error) || isAccountDisabledError(error);
}

type SessionMessageKey =
  | "sessionExpired"
  | "restaurantSuspended"
  | "accountDisabled"
  | "sessionClosedElsewhere"
  | "sessionReused";

const SESSION_MESSAGE_BY_CODE: Record<string, SessionMessageKey> = {
  RESTAURANT_INACTIVE: "restaurantSuspended",
  ACCOUNT_DISABLED: "accountDisabled",
  SESSION_REVOKED: "sessionClosedElsewhere",
  REFRESH_TOKEN_REUSED: "sessionReused",
};

export function sessionExpiredMessage(
  error: unknown,
  t: (key: SessionMessageKey) => string
) {
  const code = getApiErrorCode(error);
  return t((code && SESSION_MESSAGE_BY_CODE[code]) || "sessionExpired");
}

type RefreshOutcome = { renewed: boolean; transientError: ApiError | null };

let inFlightRefresh: Promise<RefreshOutcome> | null = null;

function isTransientRefreshError(error: unknown): error is ApiError {
  return (
    error instanceof ApiError &&
    (error.status === 0 || error.status === 429 || error.status >= 500)
  );
}

export function expireStoredSession(
  queryClient: QueryClient,
  message: string
) {
  const { accessToken, refreshToken, clearSession } =
    useAdminSessionStore.getState();

  if (!accessToken && !refreshToken) {
    return;
  }

  const viewAs = isViewAsTab();

  if (viewAs) {
    markViewAsEnded("expired");
  }

  clearSession();
  queryClient.clear();

  if (!viewAs) {
    toast.error(message, { id: "session-expired" });
  }
}

function startRefresh(
  onExpired: (error?: unknown) => void
): Promise<RefreshOutcome> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  if (!useAdminSessionStore.getState().refreshToken) {
    onExpired();
    return Promise.resolve({ renewed: false, transientError: null });
  }

  inFlightRefresh = (async (): Promise<RefreshOutcome> => {
    let usedRefreshToken: string | null = null;

    try {
      if (!Capacitor.isNativePlatform()) {
        const before = useAdminSessionStore.getState().accessToken;
        await useAdminSessionStore.persist.rehydrate();
        const latest = useAdminSessionStore.getState();
        const expiresAtMs = latest.accessTokenExpiresAt
          ? Date.parse(latest.accessTokenExpiresAt)
          : Number.NaN;

        if (
          latest.accessToken &&
          latest.accessToken !== before &&
          Number.isFinite(expiresAtMs) &&
          expiresAtMs - Date.now() > SESSION_REFRESH_MARGIN_MS
        ) {
          return { renewed: true, transientError: null };
        }
      }

      const { refreshToken, setSession } = useAdminSessionStore.getState();

      if (!refreshToken) {
        onExpired();
        return { renewed: false, transientError: null };
      }

      usedRefreshToken = refreshToken;
      const response = await authApi.refresh(refreshToken);
      setSession(response);
      return { renewed: true, transientError: null };
    } catch (error) {
      const latestRefreshToken = useAdminSessionStore.getState().refreshToken;

      if (
        usedRefreshToken &&
        latestRefreshToken &&
        latestRefreshToken !== usedRefreshToken
      ) {
        return { renewed: true, transientError: null };
      }

      if (isTransientRefreshError(error)) {
        return { renewed: false, transientError: error };
      }
      onExpired(error);
      return { renewed: false, transientError: null };
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

export async function refreshStoredSession(
  onExpired: (error?: unknown) => void
): Promise<boolean> {
  return (await startRefresh(onExpired)).renewed;
}

export async function renewSessionToken(
  failedToken: string,
  error: unknown,
  onExpired: (error?: unknown) => void
): Promise<string | null> {
  if (isTerminalAccountError(error)) {
    onExpired(error);
    return null;
  }

  const current = useAdminSessionStore.getState().accessToken;

  if (current && current !== failedToken) {
    return current;
  }

  const outcome = await startRefresh(onExpired);

  if (outcome.transientError) {
    throw outcome.transientError;
  }

  return outcome.renewed ? useAdminSessionStore.getState().accessToken : null;
}
