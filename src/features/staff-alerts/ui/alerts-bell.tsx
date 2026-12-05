"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import { useClientReady } from "@/shared/lib/use-client-ready";
import { getBranchAccessList } from "@/shared/lib/branch-access";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import type { AuthenticatedProfile } from "@/shared/types/auth";
import { BottomSheet } from "@/shared/ui/bottom-sheet";
import {
  consumeOpenRequest,
  useOpenAlertsRequested,
} from "../model/alerts-open-request";
import { useStaffAlerts } from "../model/use-staff-alerts";
import { AlertComposer } from "./alert-composer";
import { AlertList } from "./alert-list";

function AlertsBellInner({ user }: { user: AuthenticatedProfile }) {
  const t = useTranslations("StaffAlerts");
  const [manualOpen, setManualOpen] = useState(false);
  const mounted = useClientReady();
  const accessList = useMemo(() => getBranchAccessList(user), [user]);
  const [branchId] = useRememberedBranch(
    accessList.map((branch) => branch.branchId)
  );
  const openRequested = useOpenAlertsRequested();
  const open = manualOpen || openRequested;
  const closePanel = () => {
    consumeOpenRequest();
    setManualOpen(false);
  };
  const state = useStaffAlerts({
    profileId: user.profileId,
    branchId,
    panelOpen: open,
  });

  const senderRoles = accessList.find((branch) => branch.branchId === branchId)
    ?.roles;

  if (!branchId || !senderRoles || !state.available) {
    return null;
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="relative size-11 rounded-full p-0"
        aria-label={
          state.unreadCount > 0
            ? t("bellLabelUnread", { count: state.unreadCount })
            : t("bellLabel")
        }
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setManualOpen(true)}
      >
        <Bell className="size-5" aria-hidden="true" />
        {state.unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[0.6875rem] leading-none font-bold text-primary-foreground tabular-nums"
          >
            {state.unreadCount > 9 ? "9+" : state.unreadCount}
          </span>
        ) : null}
      </Button>
      {open && mounted
        ? createPortal(
            <BottomSheet
              onClose={closePanel}
              labelledBy="staff-alerts-title"
            >
              <div className="space-y-5">
                <div className="space-y-1 pr-10">
                  <h2
                    id="staff-alerts-title"
                    className="font-heading text-lg font-bold"
                  >
                    {t("title")}
                  </h2>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {t("description")}
                  </p>
                </div>
                <AlertComposer
                  key={branchId}
                  branchId={branchId}
                  senderRoles={senderRoles}
                />
                <AlertList
                  alerts={state.alerts}
                  isLoading={state.isLoading}
                  isError={state.isError}
                  seenMs={state.seenMs}
                  onRetry={() => void state.refetch()}
                />
              </div>
            </BottomSheet>,
            document.body
          )
        : null}
    </>
  );
}

export function AlertsBell() {
  const user = useAdminSessionStore((state) => state.user);

  if (user?.profileType !== "staff") {
    return null;
  }

  return <AlertsBellInner user={user} />;
}
