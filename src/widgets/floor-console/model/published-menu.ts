import { useEffect } from "react";
import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/http-client";
import { menusApi } from "@/shared/api/menus-api";
import type { BranchRole } from "@/shared/types/auth";

const PUBLISHED_MENU_STALE_TIME = 15_000;
const PREFETCH_DELAY = 2_000;
const SCHEDULE_REFETCH_INTERVAL = 60_000;

export const PUBLISHED_MENU_ROLES: BranchRole[] = ["ADMIN", "WAITER"];

export function publishedMenuOptions(accessToken: string, branchId: string) {
  return queryOptions({
    queryKey: ["orders", "published-menu", branchId],
    queryFn: () => menusApi.getPublishedMenu(accessToken, branchId),
    staleTime: PUBLISHED_MENU_STALE_TIME,
    refetchInterval: (query) =>
      query.state.data?.hasSchedule ? SCHEDULE_REFETCH_INTERVAL : false,
    retry: (failureCount, error) =>
      failureCount < 2 &&
      (!(error instanceof ApiError) ||
        error.status === 0 ||
        error.status >= 500),
  });
}

export function usePrefetchPublishedMenu(
  accessToken: string | null,
  branchId: string,
  enabled: boolean,
) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled || !accessToken || !branchId) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void queryClient
        .prefetchQuery(publishedMenuOptions(accessToken, branchId))
        .catch(() => undefined);
    }, PREFETCH_DELAY);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [accessToken, branchId, enabled, queryClient]);
}
