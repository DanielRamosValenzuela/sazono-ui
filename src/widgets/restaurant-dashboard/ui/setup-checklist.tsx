"use client";

import { useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle, CircleHelp, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { adminApi } from "@/shared/api/admin-api";
import { cashApi } from "@/shared/api/cash-api";
import { floorApi } from "@/shared/api/floor-api";
import { menusApi } from "@/shared/api/menus-api";
import { paymentAccountsApi } from "@/shared/api/payment-accounts-api";
import { printingApi } from "@/shared/api/printing-api";
import { taxDocumentsApi } from "@/shared/api/tax-documents-api";
import { Link } from "@/i18n/navigation";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import { isViewAsTab } from "@/shared/lib/view-as";
import { Card } from "@/components/ui/card";

type StepState = "done" | "pending" | "unknown";

type Step = {
  key: string;
  href: string;
  state: StepState;
  optional?: boolean;
};

const DISMISS_KEY_PREFIX = "sazono-setup-checklist-dismissed:";

function readDismissed(branchId: string) {
  try {
    return window.localStorage.getItem(DISMISS_KEY_PREFIX + branchId) === "1";
  } catch {
    return false;
  }
}

function writeDismissed(branchId: string) {
  if (isViewAsTab()) {
    return;
  }

  try {
    window.localStorage.setItem(DISMISS_KEY_PREFIX + branchId, "1");
  } catch {
    return;
  }
}

function readToken() {
  return useAdminSessionStore.getState().accessToken ?? "";
}

function subscribeNever() {
  return () => undefined;
}

function toState(
  query: { isSuccess: boolean; isError: boolean },
  done: boolean,
): StepState {
  if (query.isSuccess) {
    return done ? "done" : "pending";
  }

  return query.isError ? "unknown" : "pending";
}

export function SetupChecklist({ branchId }: { branchId: string }) {
  const t = useTranslations("SetupChecklist");
  const session = useAdminSession();
  const storedDismissed = useSyncExternalStore(
    subscribeNever,
    () => readDismissed(branchId),
    () => true,
  );
  const [dismissedBranchId, setDismissedBranchId] = useState<string | null>(
    null,
  );
  const dismissed = storedDismissed || dismissedBranchId === branchId;

  const token = session.accessToken;
  const enabled =
    session.isClientReady &&
    Boolean(token) &&
    session.adminBranches.some((branch) => branch.branchId === branchId);
  const base = ["admin", "setup-checklist", branchId];

  const stationsQuery = useQuery({
    queryKey: [...base, "stations"],
    enabled,
    retry: false,
    queryFn: () => printingApi.listStations(readToken(), branchId),
  });
  const menusQuery = useQuery({
    queryKey: [...base, "menus"],
    enabled,
    retry: false,
    queryFn: () => menusApi.listMenus(readToken(), branchId),
  });
  const tablesQuery = useQuery({
    queryKey: [...base, "tables"],
    enabled,
    retry: false,
    queryFn: () => floorApi.listTables(readToken(), branchId),
  });
  const mercadoPagoQuery = useQuery({
    queryKey: [...base, "mercado-pago"],
    enabled,
    retry: false,
    queryFn: () => paymentAccountsApi.getMercadoPagoStatus(readToken()),
  });
  const transbankQuery = useQuery({
    queryKey: [...base, "transbank"],
    enabled,
    retry: false,
    queryFn: () => paymentAccountsApi.getTransbankStatus(readToken()),
  });
  const printersQuery = useQuery({
    queryKey: [...base, "printers"],
    enabled,
    retry: false,
    queryFn: () => printingApi.listPrinters(readToken(), branchId),
  });
  const staffQuery = useQuery({
    queryKey: [...base, "staff"],
    enabled,
    retry: false,
    queryFn: () => adminApi.listStaff(readToken()),
  });
  const cashQuery = useQuery({
    queryKey: [...base, "cash"],
    enabled,
    retry: false,
    queryFn: () => cashApi.listSessions(readToken(), branchId),
  });
  const taxQuery = useQuery({
    queryKey: [...base, "tax"],
    enabled,
    retry: false,
    queryFn: () => taxDocumentsApi.getProvider(readToken(), branchId),
  });

  const paymentConnected = [mercadoPagoQuery.data, transbankQuery.data].some(
    (account) => account?.status === "CONNECTED",
  );
  const paymentQuery = paymentConnected
    ? { isSuccess: true, isError: false }
    : {
        isSuccess: mercadoPagoQuery.isSuccess && transbankQuery.isSuccess,
        isError: mercadoPagoQuery.isError || transbankQuery.isError,
      };

  const steps: Step[] = [
    {
      key: "stations",
      href: "/admin/impresion",
      state: toState(stationsQuery, (stationsQuery.data?.length ?? 0) > 0),
    },
    {
      key: "menu",
      href: "/staff/menu",
      state: toState(
        menusQuery,
        menusQuery.data?.some((menu) => menu.status === "PUBLISHED") ?? false,
      ),
    },
    {
      key: "tables",
      href: "/staff",
      state: toState(tablesQuery, (tablesQuery.data?.length ?? 0) > 0),
    },
    {
      key: "payments",
      href: "/admin/payments",
      state: toState(paymentQuery, paymentConnected),
    },
    {
      key: "printers",
      href: "/admin/impresion",
      state: toState(printersQuery, (printersQuery.data?.length ?? 0) > 0),
    },
    {
      key: "staff",
      href: "/admin/team",
      state: toState(staffQuery, (staffQuery.data?.filter((member) => member.status !== "DISABLED").length ?? 0) > 1),
    },
    {
      key: "cash",
      href: "/staff/caja",
      state: toState(cashQuery, (cashQuery.data?.sessions.length ?? 0) > 0),
    },
    {
      key: "invoicing",
      href: "/admin/invoicing",
      optional: true,
      state: toState(taxQuery, taxQuery.data?.configured === true),
    },
  ];

  const required = steps.filter((step) => !step.optional);
  const doneCount = required.filter((step) => step.state === "done").length;
  const isLoading = [
    stationsQuery,
    menusQuery,
    tablesQuery,
    mercadoPagoQuery,
    transbankQuery,
    printersQuery,
    staffQuery,
    cashQuery,
    taxQuery,
  ].some((query) => query.isLoading);

  if (!enabled || dismissed || isLoading || doneCount === required.length) {
    return null;
  }

  return (
    <Card
      aria-label={t("title")}
      variant="plain"
      as="section"
      data-tour="overview-checklist"
      className="p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold">{t("title")}</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {t("description", { done: doneCount, total: required.length })}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 shrink-0"
          aria-label={t("dismiss")}
          onClick={() => {
            writeDismissed(branchId);
            setDismissedBranchId(branchId);
          }}
        >
          <X className="size-4" />
        </Button>
      </div>

      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={required.length}
        aria-valuenow={doneCount}
        aria-label={t("title")}
      >
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${(doneCount / required.length) * 100}%` }}
        />
      </div>

      <ul className="mt-4 grid gap-2 md:grid-cols-2">
        {steps.map((step) => (
          <li key={step.key}>
            <Link
              href={step.href}
              className="flex min-h-14 items-center gap-3 rounded-2xl border border-border/70 px-4 py-2 transition-colors hover:bg-muted/60"
            >
              {step.state === "done" ? (
                <CheckCircle2
                  className="size-5 shrink-0 text-primary"
                  aria-hidden
                />
              ) : step.state === "unknown" ? (
                <CircleHelp
                  className="size-5 shrink-0 text-muted-foreground"
                  aria-hidden
                />
              ) : (
                <Circle
                  className="size-5 shrink-0 text-muted-foreground"
                  aria-hidden
                />
              )}
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block text-sm font-medium",
                    step.state === "done" && "text-muted-foreground",
                  )}
                >
                  {t(`steps.${step.key}.title`)}
                  {step.optional ? (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {t("optional")}
                    </span>
                  ) : null}
                </span>
                <span className="block text-xs leading-5 text-muted-foreground">
                  {step.state === "unknown"
                    ? t("unknown")
                    : t(`steps.${step.key}.description`)}
                </span>
              </span>
              <span className="sr-only">{t(`state.${step.state}`)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
