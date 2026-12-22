"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { hasBranchPermission } from "@/shared/lib/branch-access";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import { TabBar, tabId } from "@/shared/ui/tab-bar";
import { PendingTab } from "./pending-tab";
import { BranchPicker } from "./tip-parts";

const loading = () => <Skeleton className="h-56 w-full rounded-3xl" />;
const HistoryTab = dynamic(
  () => import("./history-tab").then((module) => module.HistoryTab),
  { loading },
);
const AgreementTab = dynamic(
  () => import("./agreement-tab").then((module) => module.AgreementTab),
  { loading },
);

const TABS = ["pending", "history", "agreement"] as const;

export function AdminTipsPanel() {
  const t = useTranslations("TipsAdmin");
  const session = useAdminSession();
  const [tab, setTab] = useState<(typeof TABS)[number]>("pending");
  const branches = session.supervisorBranches;
  const [branchId, setBranchId] = useRememberedBranch(
    branches.map((branch) => branch.branchId),
  );
  const branch =
    branches.find((entry) => entry.branchId === branchId) ?? null;
  const token = session.accessToken;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {t("title")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t("description")}
        </p>
      </header>

      {!branch || !token ? (
        <p className="text-sm text-muted-foreground">{t("noBranch")}</p>
      ) : (
        <>
          <BranchPicker
            branches={branches}
            value={branch.branchId}
            onChange={setBranchId}
          />
          <TabBar
            tabs={TABS.map((id) => ({ id, label: t(`tabs.${id}`) }))}
            value={tab}
            onChange={setTab}
            label={t("title")}
            idPrefix="tips"
            panelId="tips-panel"
          />
          <div
            id="tips-panel"
            role="tabpanel"
            aria-labelledby={tabId("tips", tab)}
            key={branch.branchId}
          >
            {tab === "pending" ? (
              <PendingTab token={token} branchId={branch.branchId} />
            ) : tab === "history" ? (
              <HistoryTab token={token} branchId={branch.branchId} />
            ) : (
              <AgreementTab
                token={token}
                branchId={branch.branchId}
                canEdit={hasBranchPermission(branch, ["ADMIN"])}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
