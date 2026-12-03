"use client";

import { useQuery } from "@tanstack/react-query";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { adminApi } from "@/shared/api/admin-api";
import { cashApi } from "@/shared/api/cash-api";
import {
  getBranchAccessList,
  hasBranchPermission,
} from "@/shared/lib/branch-access";
import type { BranchRole } from "@/shared/types/auth";

const CASH_OPEN_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "CASHIER"];

export function useCashGate(branchId: string | null | undefined) {
  const session = useAdminSession();
  const token = session.accessToken;
  const ready = session.isClientReady && Boolean(token) && Boolean(branchId);
  const branch =
    (session.user ? getBranchAccessList(session.user) : []).find(
      (item) => item.branchId === branchId,
    ) ?? null;
  const canOpen = hasBranchPermission(branch, CASH_OPEN_ROLES);

  const settingsQuery = useQuery({
    queryKey: ["floor", "branch-settings", token],
    enabled: ready,
    queryFn: () => adminApi.listBranches(token!),
  });
  const currentQuery = useQuery({
    queryKey: ["cash", "current", branchId],
    enabled: ready && canOpen,
    queryFn: () => cashApi.current(token!, branchId!),
  });

  const requireOpen =
    settingsQuery.data?.find((item) => item.branchId === branchId)?.settings
      ?.requireOpenCashSession ?? false;

  return {
    canOpen,
    requireOpen,
    hasOpenSession: currentQuery.isSuccess
      ? Boolean(currentQuery.data.session)
      : null,
  };
}
