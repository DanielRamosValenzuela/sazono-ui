"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ApiError, setUnauthorizedHandler } from "@/shared/api/http-client";
import { getApiErrorCode } from "@/shared/lib/api-error-code";
import { getViewAsMeta } from "@/shared/lib/view-as";
import { useAdminSessionStore } from "./admin-session.store";
import {
  expireStoredSession,
  isAccountDisabledError,
  isRestaurantInactiveError,
  refreshStoredSession,
  renewSessionToken,
  sessionExpiredMessage,
} from "./session-manager";

const UNAUTHORIZED_COOLDOWN_MS = 5_000;

export function useSessionExpiryWatcher() {
  const t = useTranslations("AdminShell");
  const queryClient = useQueryClient();

  useEffect(() => {
    let lastHandledAt = 0;

    const expire = (error?: unknown) =>
      expireStoredSession(queryClient, sessionExpiredMessage(error, t));

    setUnauthorizedHandler((failedToken, error) =>
      renewSessionToken(failedToken, error, expire)
    );

    const handleUnauthorized = (error: unknown) => {
      if (
        !useAdminSessionStore.getState().accessToken ||
        getApiErrorCode(error) === "SESSION_RENEWED"
      ) {
        return;
      }

      if (isRestaurantInactiveError(error)) {
        expireStoredSession(queryClient, t("restaurantSuspended"));
        return;
      }

      if (isAccountDisabledError(error)) {
        expireStoredSession(queryClient, t("accountDisabled"));
        return;
      }

      const now = Date.now();
      if (now - lastHandledAt < UNAUTHORIZED_COOLDOWN_MS) {
        return;
      }
      lastHandledAt = now;

      void refreshStoredSession(expire);
    };

    const handleError = (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(error);
      } else if (
        getViewAsMeta() &&
        getApiErrorCode(error) === "SUPPORT_SESSION_ENDED"
      ) {
        expire(error);
      }
    };

    const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error") {
        handleError(event.action.error);
      }
    });

    const unsubscribeMutations = queryClient
      .getMutationCache()
      .subscribe((event) => {
        if (event.type === "updated" && event.action.type === "error") {
          handleError(event.action.error);
        }
      });

    const viewAs = getViewAsMeta();
    const viewAsTimer =
      viewAs && !viewAs.endedAt
        ? window.setTimeout(
            () => expire(),
            Math.max(0, Date.parse(viewAs.expiresAt) - Date.now())
          )
        : undefined;

    return () => {
      window.clearTimeout(viewAsTimer);
      setUnauthorizedHandler(null);
      unsubscribeQueries();
      unsubscribeMutations();
    };
  }, [queryClient, t]);
}
