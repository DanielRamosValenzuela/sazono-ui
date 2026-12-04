import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authApi } from "@/shared/api/auth-api";
import { ApiError } from "@/shared/api/http-client";
import { getApiErrorCode } from "@/shared/lib/api-error-code";
import { useAdminSessionStore } from "./admin-session.store";

export function isRestaurantInactiveError(error: unknown) {
  return getApiErrorCode(error) === "RESTAURANT_INACTIVE";
}

export function sessionExpiredMessage(
  error: unknown,
  t: (key: "sessionExpired" | "restaurantSuspended") => string
) {
  return t(
    isRestaurantInactiveError(error) ? "restaurantSuspended" : "sessionExpired"
  );
}

let inFlightRefresh: Promise<boolean> | null = null;

function isTransientRefreshError(error: unknown) {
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

  clearSession();
  queryClient.clear();
  toast.error(message, { id: "session-expired" });
}

export function refreshStoredSession(
  onExpired: (error?: unknown) => void
): Promise<boolean> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  const { refreshToken, setSession } = useAdminSessionStore.getState();

  if (!refreshToken) {
    onExpired();
    return Promise.resolve(false);
  }

  inFlightRefresh = (async () => {
    try {
      const response = await authApi.refresh(refreshToken);
      setSession(response);
      return true;
    } catch (error) {
      if (!isTransientRefreshError(error)) {
        onExpired(error);
      }
      return false;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

export async function renewSessionToken(
  failedToken: string,
  error: unknown,
  onExpired: (error?: unknown) => void
): Promise<string | null> {
  if (isRestaurantInactiveError(error)) {
    onExpired(error);
    return null;
  }

  const current = useAdminSessionStore.getState().accessToken;

  if (current && current !== failedToken) {
    return current;
  }

  const renewed = await refreshStoredSession(onExpired);

  return renewed ? useAdminSessionStore.getState().accessToken : null;
}
