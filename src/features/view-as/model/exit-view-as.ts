import type { QueryClient } from "@tanstack/react-query";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import { supportSessionsApi } from "@/shared/api/support-sessions-api";
import { markViewAsEnded } from "@/shared/lib/view-as";

export async function exitViewAs(queryClient: QueryClient) {
  const token = useAdminSessionStore.getState().accessToken;

  if (token) {
    await supportSessionsApi.endCurrent(token).catch(() => undefined);
  }

  markViewAsEnded("exited");
  useAdminSessionStore.getState().clearSession();
  queryClient.clear();
  window.close();
}
