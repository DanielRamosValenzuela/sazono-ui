"use client";

import { useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { useTranslations } from "next-intl";
import { authApi } from "@/shared/api/auth-api";
import { ApiError } from "@/shared/api/http-client";
import { getBranchAccessList, hasBranchPermission } from "@/shared/lib/branch-access";
import { resolvePlatformRole } from "@/shared/lib/platform-role";
import { deviceTokensApi } from "@/shared/api/device-tokens-api";
import { sessionApi } from "@/shared/api/session-api";
import type { AuthResponse } from "@/shared/types/auth";
import { useClientReady } from "@/shared/lib/use-client-ready";
import { isViewAsTab } from "@/shared/lib/view-as";
import { getCurrentFcmToken } from "@/features/push-notifications/model/device-token-registry";
import { useAdminSessionStore } from "./admin-session.store";
import {
  expireStoredSession,
  isAccountDisabledError,
  refreshStoredSession,
  sessionExpiredMessage,
} from "./session-manager";

const SESSION_STALE_TIME_MS = 5 * 60_000;
const SESSION_REFRESH_MARGIN_MS = 60_000;

function readStoredAccessToken() {
  return useAdminSessionStore.getState().accessToken ?? "";
}

export function useAdminSession() {
  const t = useTranslations("AdminShell");
  const queryClient = useQueryClient();
  const isClientReady = useClientReady();
  const accessToken = useAdminSessionStore((state) => state.accessToken);
  const accessTokenExpiresAt = useAdminSessionStore(
    (state) => state.accessTokenExpiresAt
  );
  const refreshToken = useAdminSessionStore((state) => state.refreshToken);
  const storedUser = useAdminSessionStore((state) => state.user);
  const setStoreSession = useAdminSessionStore((state) => state.setSession);
  const syncUser = useAdminSessionStore((state) => state.syncUser);
  const clearSession = useAdminSessionStore((state) => state.clearSession);
  const accessTokenExpiresAtMs = accessTokenExpiresAt
    ? Date.parse(accessTokenExpiresAt)
    : Number.NaN;
  const hasSessionExpiration = Number.isFinite(accessTokenExpiresAtMs);

  const setSession = useCallback(
    (response: AuthResponse) => {
      queryClient.clear();
      setStoreSession(response);
    },
    [queryClient, setStoreSession]
  );

  const clearActiveSession = useCallback(() => {
    clearSession();
    queryClient.clear();
  }, [clearSession, queryClient]);

  const handleSessionExpired = useCallback(
    (error?: unknown) =>
      expireStoredSession(queryClient, sessionExpiredMessage(error, t)),
    [queryClient, t]
  );

  const refreshSession = useCallback(
    () => refreshStoredSession(handleSessionExpired),
    [handleSessionExpired]
  );

  useEffect(() => {
    if (!isClientReady || !accessToken || isViewAsTab()) {
      return;
    }

    if (!hasSessionExpiration) {
      if (refreshToken) {
        void refreshSession();
      }
      return;
    }

    const msUntilRefresh =
      accessTokenExpiresAtMs - Date.now() - SESSION_REFRESH_MARGIN_MS;

    if (msUntilRefresh <= 0) {
      void refreshSession();
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void refreshSession();
    }, msUntilRefresh);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    accessToken,
    accessTokenExpiresAtMs,
    hasSessionExpiration,
    isClientReady,
    refreshSession,
    refreshToken,
  ]);

  const currentUserQuery = useQuery({
    queryKey: ["session", "me"],
    enabled: isClientReady && Boolean(accessToken),
    retry: false,
    initialData: storedUser ?? undefined,
    initialDataUpdatedAt: 0,
    staleTime: SESSION_STALE_TIME_MS,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      try {
        const nextUser = await authApi.getCurrentUser(readStoredAccessToken());
        syncUser(nextUser);
        return nextUser;
      } catch (error) {
        if (
          (error instanceof ApiError && error.status === 403) ||
          isAccountDisabledError(error)
        ) {
          expireStoredSession(queryClient, t("accountDisabled"));
        }
        throw error;
      }
    },
  });

  const user = currentUserQuery.data ?? storedUser;

  const isPlatformAdmin = user?.profileType === "platform_admin";
  const platformRole = resolvePlatformRole(user);
  const adminBranches =
    user?.profileType === "staff"
      ? user.branchRoles.filter((branchRole) => branchRole.role === "ADMIN")
      : [];
  const branchAccessList =
    user?.profileType === "staff" ? getBranchAccessList(user) : [];
  const supervisorBranches = branchAccessList.filter((branch) =>
    hasBranchPermission(branch, ["ADMIN", "SUPERVISOR"])
  );
  const selectableAdminBranches = branchAccessList.filter((branch) =>
    hasBranchPermission(branch, ["ADMIN"])
  );

  const hasAnyRole = (roles: string[]) =>
    user?.profileType === "staff"
      ? user.branchRoles.some((branchRole) => roles.includes(branchRole.role))
      : false;

  const canAccessFloor = hasAnyRole([
    "ADMIN",
    "SUPERVISOR",
    "WAITER",
    "CASHIER",
  ]);
  const canAccessMenuStudio = hasAnyRole(["ADMIN"]);
  const canAccessKitchen = hasAnyRole([
    "ADMIN",
    "SUPERVISOR",
    "KITCHEN",
    "BAR",
  ]);

  const canViewFullReports = hasAnyRole(["ADMIN", "SUPERVISOR"]);
  const canAccessReports = canViewFullReports || hasAnyRole(["CASHIER"]);

  const refreshUser = async () => {
    if (!accessToken || !hasSessionExpiration) {
      return null;
    }

    const nextUser = await queryClient.fetchQuery({
      queryKey: ["session", "me"],
      queryFn: () => authApi.getCurrentUser(readStoredAccessToken()),
      staleTime: 0,
    });

    syncUser(nextUser);
    return nextUser;
  };

  const unregisterDeviceToken = async () => {
    const fcmToken = getCurrentFcmToken();

    if (!Capacitor.isNativePlatform() || !accessToken || !fcmToken) {
      return;
    }

    await deviceTokensApi.unregister(accessToken, fcmToken).catch((error) => {
      console.warn("[push] device token unregister error:", error);
    });
  };

  const logout = () => {
    const storedRefreshToken = useAdminSessionStore.getState().refreshToken;
    const unregistered = unregisterDeviceToken();

    if (storedRefreshToken) {
      void unregistered
        .then(() => sessionApi.logout(storedRefreshToken))
        .catch(() => undefined);
    }

    clearActiveSession();
  };

  const logoutEverywhere = async () => {
    const send = () => sessionApi.logoutAll(readStoredAccessToken());

    try {
      await send();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && (await refreshSession())) {
        await send();
      } else {
        throw error;
      }
    }

    clearActiveSession();
  };

  return {
    isClientReady,
    accessToken,
    accessTokenExpiresAt: accessToken ? accessTokenExpiresAt : null,
    user,
    userError: currentUserQuery.isError ? currentUserQuery.error : null,
    isPlatformAdmin,
    isPlatformOwner: platformRole === "OWNER",
    isPlatformSupport: platformRole === "SUPPORT",
    isRestaurantAdmin: adminBranches.length > 0,
    isRestaurantOwner: user?.isRestaurantOwner !== false,
    hasNoBranchRoles:
      user?.profileType === "staff" && user.branchRoles.length === 0,
    hasOnlyInactiveBranches:
      user?.profileType === "staff" &&
      user.branchRoles.length > 0 &&
      branchAccessList.length === 0,
    adminBranches,
    supervisorBranches,
    selectableAdminBranches,
    canAccessFloor,
    canAccessMenuStudio,
    canAccessKitchen,
    canViewFullReports,
    canAccessReports,
    setSession,
    refreshUser,
    logout,
    logoutEverywhere,
  };
}
