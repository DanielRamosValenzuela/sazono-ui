"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import {
  getBranchAccessList,
  hasBranchPermission,
} from "@/shared/lib/branch-access";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import { SelectInput } from "@/shared/ui/form-controls";
import { TabBar, tabId } from "@/shared/ui/tab-bar";
import { DevicesTab } from "./devices-tab";
import { JobsTab } from "./jobs-tab";
import { PrintersTab } from "./printers-tab";
import { StationsTab } from "./stations-tab";

const TABS = ["printers", "stations", "jobs", "devices"] as const;
type Tab = (typeof TABS)[number];

export function PrintingPanel() {
  const t = useTranslations("AdminPrinting");
  const session = useAdminSession();
  const [tab, setTab] = useState<Tab>("printers");
  const branches =
    session.user?.profileType === "staff"
      ? getBranchAccessList(session.user).filter((branch) =>
          hasBranchPermission(branch, ["ADMIN"]),
        )
      : [];
  const [selected, setSelected] = useRememberedBranch(
    branches.map((entry) => entry.branchId)
  );
  const branch =
    branches.find((entry) => entry.branchId === selected) ?? branches[0];
  const token = session.accessToken;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {t("pageTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t("pageDescription")}
        </p>
      </header>

      {!branch ? (
        <p className="text-sm text-muted-foreground">{t("noBranch")}</p>
      ) : (
        <>
          {branches.length > 1 ? (
            <div className="w-full sm:w-64">
              <label htmlFor="printing-branch" className="sr-only">
                {t("branch")}
              </label>
              <SelectInput
                id="printing-branch"
                value={branch.branchId}
                onChange={(event) => setSelected(event.target.value)}
              >
                {branches.map((entry) => (
                  <option key={entry.branchId} value={entry.branchId}>
                    {entry.branchName}
                  </option>
                ))}
              </SelectInput>
            </div>
          ) : null}

          <TabBar
            tabs={TABS.map((entry) => ({ id: entry, label: t(`tabs.${entry}`) }))}
            value={tab}
            onChange={setTab}
            label={t("pageTitle")}
            idPrefix="printing"
            panelId="printing-tabpanel"
            className="grid grid-cols-2 overflow-visible sm:grid-cols-4"
          />

          <div
            role="tabpanel"
            id="printing-tabpanel"
            aria-labelledby={tabId("printing", tab)}
            key={`${tab}-${branch.branchId}`}
          >
            {tab === "printers" ? (
              <PrintersTab token={token} branchId={branch.branchId} />
            ) : tab === "stations" ? (
              <StationsTab token={token} branchId={branch.branchId} />
            ) : tab === "jobs" ? (
              <JobsTab token={token} branchId={branch.branchId} />
            ) : (
              <DevicesTab token={token} branchId={branch.branchId} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
