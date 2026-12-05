"use client";

import { useEffect } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { useAdminSessionStore } from "./admin-session.store";

export function useSessionUserCacheGuard(queryClient: QueryClient) {
  useEffect(
    () =>
      useAdminSessionStore.subscribe((state, previous) => {
        const previousId = previous.user?.profileId ?? null;

        if (previousId !== null && previousId !== (state.user?.profileId ?? null)) {
          queryClient.clear();
        }
      }),
    [queryClient],
  );
}
