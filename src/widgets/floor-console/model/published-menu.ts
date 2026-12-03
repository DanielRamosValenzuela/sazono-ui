import { useEffect } from "react";
import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { menusApi } from "@/shared/api/menus-api";
import type { BranchRole } from "@/shared/types/auth";

const PUBLISHED_MENU_STALE_TIME = 5 * 60_000;
const PREFETCH_DELAY = 2_000;

export const PUBLISHED_MENU_ROLES: BranchRole[] = ["ADMIN", "WAITER"];

export function publishableMenusOptions(accessToken: string, branchId: string) {
  return queryOptions({
    queryKey: ["orders", "publishable-menus", branchId],
    queryFn: () => menusApi.listMenus(accessToken, branchId),
    staleTime: PUBLISHED_MENU_STALE_TIME,
  });
}

export function publishableMenuDetailOptions(
  accessToken: string,
  menuId: string,
) {
  return queryOptions({
    queryKey: ["orders", "publishable-menu-detail", menuId],
    queryFn: () => menusApi.getMenuDetail(accessToken, menuId),
    staleTime: PUBLISHED_MENU_STALE_TIME,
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

    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      void queryClient
        .fetchQuery(publishableMenusOptions(accessToken, branchId))
        .then((menus) => {
          const published = menus.find((menu) => menu.status === "PUBLISHED");

          if (!cancelled && published) {
            return queryClient.prefetchQuery(
              publishableMenuDetailOptions(accessToken, published.menuId),
            );
          }
        })
        .catch(() => undefined);
    }, PREFETCH_DELAY);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [accessToken, branchId, enabled, queryClient]);
}
