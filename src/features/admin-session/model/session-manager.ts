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

  clearSession();
  queryClient.clear();
  toast.error(message, { id: "session-expired" });
}

function startRefresh(
  onExpired: (error?: unknown) => void
): Promise<RefreshOutcome> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  const { refreshToken, setSession } = useAdminSessionStore.getState();

  if (!refreshToken) {
    onExpired();
    return Promise.resolve({ renewed: false, transientError: null });
  }

  inFlightRefresh = (async (): Promise<RefreshOutcome> => {
    try {
      const response = await authApi.refresh(refreshToken);
      setSession(response);
      return { renewed: true, transientError: null };
    } catch (error) {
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
  if (isRestaurantInactiveError(error)) {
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
