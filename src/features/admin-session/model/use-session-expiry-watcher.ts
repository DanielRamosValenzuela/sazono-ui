"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ApiError } from "@/shared/api/http-client";
import { useAdminSessionStore } from "./admin-session.store";
import { expireStoredSession, refreshStoredSession } from "./session-manager";

const UNAUTHORIZED_COOLDOWN_MS = 5_000;

export function useSessionExpiryWatcher() {
  const t = useTranslations("AdminShell");
  const queryClient = useQueryClient();

  useEffect(() => {
    let lastHandledAt = 0;

    const handleUnauthorized = () => {
      if (!useAdminSessionStore.getState().accessToken) {
        return;
      }

      const now = Date.now();
      if (now - lastHandledAt < UNAUTHORIZED_COOLDOWN_MS) {
        return;
      }
      lastHandledAt = now;

      void refreshStoredSession(() =>
        expireStoredSession(queryClient, t("sessionExpired"))
      );
    };

    const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
      if (
        event.type === "updated" &&
        event.action.type === "error" &&
        event.action.error instanceof ApiError &&
        event.action.error.status === 401
      ) {
        handleUnauthorized();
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
          handleUnauthorized();
        }
      });

    return () => {
      unsubscribeQueries();
      unsubscribeMutations();
    };
  }, [queryClient, t]);
}
