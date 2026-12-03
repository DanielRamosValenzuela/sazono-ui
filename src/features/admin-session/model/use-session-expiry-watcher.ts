"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ApiError } from "@/shared/api/http-client";
import { useAdminSessionStore } from "./admin-session.store";
import {
  expireStoredSession,
  isRestaurantInactiveError,
  refreshStoredSession,
  sessionExpiredMessage,
} from "./session-manager";

const UNAUTHORIZED_COOLDOWN_MS = 5_000;

export function useSessionExpiryWatcher() {
  const t = useTranslations("AdminShell");
  const queryClient = useQueryClient();

  useEffect(() => {
    let lastHandledAt = 0;

    const handleUnauthorized = (error: unknown) => {
      if (!useAdminSessionStore.getState().accessToken) {
        return;
      }

      if (isRestaurantInactiveError(error)) {
        expireStoredSession(queryClient, t("restaurantSuspended"));
        return;
      }

      const now = Date.now();
      if (now - lastHandledAt < UNAUTHORIZED_COOLDOWN_MS) {
        return;
      }
      lastHandledAt = now;

      void refreshStoredSession((refreshError) =>
        expireStoredSession(
          queryClient,
          sessionExpiredMessage(refreshError, t)
        )
      );
    };

    const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
      if (
        event.type === "updated" &&
        event.action.type === "error" &&
        event.action.error instanceof ApiError &&
        event.action.error.status === 401
      ) {
        handleUnauthorized(event.action.error);
      }
    });

    const unsubscribeMutations = queryClient
      .getMutationCache()
      .subscribe((event) => {
        if (
          event.type === "updated" &&
          event.action.type === "error" &&
          event.action.error instanceof ApiError &&
          event.action.error.status === 401
        ) {
          handleUnauthorized(event.action.error);
        }
      });

    return () => {
      unsubscribeQueries();
      unsubscribeMutations();
    };
  }, [queryClient, t]);
}
