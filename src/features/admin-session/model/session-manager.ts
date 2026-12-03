import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authApi } from "@/shared/api/auth-api";
import { useAdminSessionStore } from "./admin-session.store";

let inFlightRefresh: Promise<boolean> | null = null;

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

export function refreshStoredSession(onExpired: () => void): Promise<boolean> {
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
    } catch {
      onExpired();
      return false;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}
