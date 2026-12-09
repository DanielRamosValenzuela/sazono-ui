"use client";

import { Suspense, useEffect, useRef } from "react";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
} from "@tanstack/react-query";
import { Download, Receipt, Users, Wallet, HandCoins } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { reportsApi, retryReportRequest } from "@/shared/api/reports-api";
import { downloadLocalizedCsv } from "../lib/download-localized-csv";
import {
  DEFAULT_REPORT_SORT,
  REPORT_FILTER_SUPPORT,
  type ReportFilters,
  type ReportKindKey,
  type ReportSort,
  type ReportTab,
} from "@/shared/types/reports";
import { formatMoney } from "@/shared/lib/format";
import {
  getBranchAccessList,
  hasBranchPermission,
} from "@/shared/lib/branch-access";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import { SelectInput, TextInput } from "@/shared/ui/form-controls";
import { StatCard } from "@/shared/ui/stat-card";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { downloadBlob } from "./download-blob";
import { ReportFilterBar } from "./filter-bar";
import { formatBusinessHour } from "./report-format";
import { useBusinessDayStart } from "./use-business-day-start";
import { KpiStrip } from "./kpi-strip";
import {
  applyPatch,
  effectiveFilters,
  effectiveSort,
  filtersError,
  filtersToParams,
  parseFilters,
  parseSort,
  sortToParams,
  type FilterPatch,
  type SavedView,
} from "./report-filters";
import {
  MAX_CSV_RANGE_DAYS,
  MAX_RANGE_DAYS,
  RANGE_PRESETS,
  isRangePreset,
  isValidDateKey,
  rangeDays,
  resolveRange,
  type RangePreset,
} from "./report-range";
import {
  REFUND_CHIP_PARAMS,
  TAB_LABELS,
  exportTarget,
  parseBucket,
  parseOpenKind,
  parseRefundChips,
  parseSalesByView,
  parseTab,
  tabKind,
  visibleTabs,
  type RefundChips,
} from "./report-tabs";
import { TabBar, tabId } from "@/shared/ui/tab-bar";
import { useReportFilterOptions } from "./use-report-filter-options";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

const TabFallback = () => <Skeleton className="h-96 w-full" />;

const DiscountsTab = dynamic(
  () => import("./discounts-tab").then((module) => module.DiscountsTab),
  { loading: TabFallback }
);

const WasteTab = dynamic(
  () => import("./waste-tab").then((module) => module.WasteTab),
  { loading: TabFallback }
);

const DailyZTab = dynamic(
  () => import("./daily-z-tab").then((module) => module.DailyZTab),
  { loading: TabFallback }
);
const HierarchyTab = dynamic(
  () => import("./hierarchy-tab").then((module) => module.HierarchyTab),
  { loading: TabFallback }
);
const OpenTabsTab = dynamic(
  () => import("./open-tabs-tab").then((module) => module.OpenTabsTab),
  { loading: TabFallback }
);
const PaymentsTab = dynamic(
  () => import("./payments-tab").then((module) => module.PaymentsTab),
  { loading: TabFallback }
);
const RefundsTab = dynamic(
  () => import("./refunds-tab").then((module) => module.RefundsTab),
  { loading: TabFallback }
);
const SalesByTab = dynamic(
  () => import("./sales-by-tab").then((module) => module.SalesByTab),
  { loading: TabFallback }
);
const SalesTab = dynamic(
  () => import("./sales-tab").then((module) => module.SalesTab),
  { loading: TabFallback }
);
const TipsTab = dynamic(
  () => import("./tips-tab").then((module) => module.TipsTab),
  { loading: TabFallback }
);

const PAGE_SIZE = 50;
const PRINT_Z_ONLY_CSS =
  "@media print{body header,body aside,body nav{display:none!important}body *:has(>aside){display:block!important}}";
const REPORT_ROLES = ["ADMIN", "SUPERVISOR", "CASHIER"] as const;
const FULL_ROLES = ["ADMIN", "SUPERVISOR"] as const;

export function ReportsPanel() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <ReportsContent />
    </Suspense>
  );
}

function ReportsContent() {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("Reports");
  const tViews = useTranslations("ReportsSavedViews");
  const locale = useLocale();
  const session = useAdminSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const branches =
    session.user?.profileType === "staff"
      ? getBranchAccessList(session.user).filter((branch) =>
          hasBranchPermission(branch, [...REPORT_ROLES]),
        )
      : [];

  const [rememberedBranch, rememberBranch] = useRememberedBranch(
    branches.map((entry) => entry.branchId)
  );
  const requestedBranch = searchParams.get("branch") ?? rememberedBranch;
  const branch =
    branches.find((entry) => entry.branchId === requestedBranch) ??
    branches[0] ??
    null;
  const branchId = branch?.branchId ?? null;
  const fullAccess = hasBranchPermission(branch, [...FULL_ROLES]);

  const tab: ReportTab = parseTab(searchParams.get("tab"), fullAccess);
  const salesByView = parseSalesByView(searchParams.get("by"), fullAccess);
  const bucket = parseBucket(searchParams.get("bucket"));
  const openKind = parseOpenKind(searchParams.get("openKind"));
  const tabs = visibleTabs(fullAccess);
  const presetParam = searchParams.get("preset");
  const preset: RangePreset =
    fullAccess && isRangePreset(presetParam) ? presetParam : "today";
  const businessDay = useBusinessDayStart(session.accessToken ?? null, branchId);
  const range = resolveRange(
    preset,
    {
      from: searchParams.get("from") ?? undefined,
      to: searchParams.get("to") ?? undefined,
    },
    businessDay.hour,
  );
  const rangeIsOrdered =
    isValidDateKey(range.from) &&
    isValidDateKey(range.to) &&
    range.from <= range.to;
  const rangeLength = rangeIsOrdered ? rangeDays(range.from, range.to) : 0;
  const rangeIsValid = rangeIsOrdered && rangeLength <= MAX_RANGE_DAYS;
  const csvRangeOk = rangeLength <= MAX_CSV_RANGE_DAYS;

  const filters = parseFilters(searchParams);
  const sort = parseSort(searchParams);
  const refundChips = parseRefundChips((name) => searchParams.get(name));
  const tabView = {
    tab,
    salesBy: salesByView,
    bucket,
    openKind,
    refundChips,
  };
  const kind: ReportKindKey = tabKind(tabView);
  const tabFilters = effectiveFilters(kind, filters, fullAccess);
  const tabSort = effectiveSort(kind, sort);
  const filterCount = Object.keys(tabFilters).length;
  const validationError = filtersError(tabFilters);

  const latestParams = useRef<Record<string, string>>({});

  useEffect(() => {
    latestParams.current = Object.fromEntries(searchParams.entries());
  }, [searchParams]);

  const updateParams = (updates: Record<string, string | undefined>) => {
    const next = { ...latestParams.current };

    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        next[key] = value;
      } else {
        delete next[key];
      }
    }

    latestParams.current = next;
    router.replace({ pathname, query: next }, { scroll: false });
  };

  const currentFilters = () =>
    parseFilters({ get: (name) => latestParams.current[name] ?? null });

  const changeFilters = (patch: FilterPatch) =>
    updateParams(filtersToParams(applyPatch(currentFilters(), patch)));

  const changeSort = (next: ReportSort) => updateParams(sortToParams(next));

  const changeRefundChips = (patch: Partial<RefundChips>) =>
    updateParams(
      Object.fromEntries(
        Object.entries(patch).map(([key, value]) => [
          REFUND_CHIP_PARAMS[key as keyof RefundChips],
          value,
        ]),
      ),
    );

  const replaceFilters = (next: ReportFilters, nextSort: ReportSort) =>
    updateParams({ ...filtersToParams(next), ...sortToParams(nextSort) });

  const clearChipParams = Object.fromEntries(
    Object.values(REFUND_CHIP_PARAMS).map((param) => [param, ""]),
  );

  const clearFilters = () =>
    updateParams({ ...filtersToParams({}), ...clearChipParams });

  const applyView = (view: SavedView) => {
    const supportsAll = (target: ReportKindKey) =>
      Object.keys(view.filters).every((key) =>
        REPORT_FILTER_SUPPORT[target].some((entry) => entry === key),
      );

    const target = view.tab && tabs.includes(view.tab) ? view.tab : null;

    updateParams({
      ...filtersToParams(view.filters),
      ...sortToParams(view.sort),
      ...(target
        ? { tab: target }
        : supportsAll(kind)
          ? {}
          : { tab: "sales" }),
    });
  };

  const selectPreset = (nextPreset: RangePreset) =>
    updateParams(
      nextPreset === "custom"
        ? { preset: nextPreset, from: range.from, to: range.to }
        : { preset: nextPreset },
    );

  const selectBranch = (nextBranch: string) => {
    rememberBranch(nextBranch);
    updateParams({
      branch: nextBranch,
      ...filtersToParams({}),
      ...clearChipParams,
    });
  };

  const enabled =
    session.isClientReady &&
    Boolean(session.accessToken) &&
    Boolean(branchId) &&
    rangeIsValid &&
    businessDay.ready &&
    validationError === null;

  const optionsQuery = useReportFilterOptions(
    session.accessToken ?? null,
    branchId,
    session.isClientReady,
  );

  const salesQuery = useInfiniteQuery({
    queryKey: [
      "reports",
      "sales",
      branchId,
      range.from,
      range.to,
      tabFilters,
      tab === "sales" ? tabSort : DEFAULT_REPORT_SORT,
    ],
    enabled: enabled && (tab === "sales" || !fullAccess),
    placeholderData: keepPreviousData,
    retry: retryReportRequest,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      reportsApi.getSalesByOrder(session.accessToken!, branchId!, {
        ...range,
        filters: tabFilters,
        sort: tab === "sales" ? tabSort : DEFAULT_REPORT_SORT,
        cursor: pageParam,
        limit: PAGE_SIZE,
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const paymentsQuery = useInfiniteQuery({
    queryKey: [
      "reports",
      "payments",
      branchId,
      range.from,
      range.to,
      tabFilters,
      tabSort,
    ],
    enabled: enabled && tab === "payments",
    placeholderData: keepPreviousData,
    retry: retryReportRequest,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      reportsApi.getPayments(session.accessToken!, branchId!, {
        ...range,
        filters: tabFilters,
        sort: tabSort,
        cursor: pageParam,
        limit: PAGE_SIZE,
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      const target = exportTarget(tabView);
      const sorted =
        target.kind === "sales-by-order" ||
        target.kind === "payments" ||
        target.kind === "refunds";
      const blob = await downloadLocalizedCsv(
        (extra) =>
          reportsApi.downloadCsv(
            session.accessToken!,
            branchId!,
            target.kind,
            {
              ...range,
              filters: tabFilters,
              sort: sorted ? tabSort : undefined,
            },
            undefined,
            extra,
          ),
        locale,
        target.extra,
      );
      downloadBlob(
        blob,
        `${target.file}_${branchId}_${range.from}_${range.to}.csv`,
      );
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("exportError")));
    },
  });

  if (!branch) {
    return null;
  }

  const totals = salesQuery.data?.pages[0]?.totals;
  const billsCount = totals?.bills ?? 0;
  const netSales = Number(totals?.net ?? 0);
  const averageTicket =
    billsCount > 0 ? Math.round(Math.max(0, netSales) / billsCount) : 0;
  const cardsFailed = salesQuery.isError;

  const showFilterBox = tab !== "dailyZ" || branches.length > 1;

  return (
    <div className="space-y-6">
      {tab === "dailyZ" ? <style>{PRINT_Z_ONLY_CSS}</style> : null}
      <header className="print:hidden">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {fullAccess ? t("title") : t("titleCashier")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {fullAccess ? t("description") : t("descriptionCashier")}
        </p>
      </header>

      {showFilterBox ? (
        <div className="z-10 -mx-1 space-y-3 rounded-2xl border border-border/70 bg-background/95 p-3 shadow-sm backdrop-blur md:sticky md:top-[4.25rem] print:hidden">
          <div className="flex flex-wrap items-end gap-3">
            {branches.length > 1 ? (
              <div className="w-full sm:w-56">
                <label htmlFor="reports-branch" className="sr-only">
                  {t("branch")}
                </label>
                <SelectInput
                  id="reports-branch"
                  value={branch.branchId}
                  onChange={(event) => selectBranch(event.target.value)}
                >
                  {branches.map((entry) => (
                    <option key={entry.branchId} value={entry.branchId}>
                      {entry.branchName}
                    </option>
                  ))}
                </SelectInput>
              </div>
            ) : null}

            {tab === "dailyZ" ? null : fullAccess ? (
              <div
                className="-mx-1 flex w-[calc(100%+0.5rem)] gap-1.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
                role="group"
                aria-label={t("rangeLabel")}
              >
                {RANGE_PRESETS.map((entry) => (
                  <Button
                    key={entry}
                    size="sm"
                    variant={preset === entry ? "default" : "outline"}
                    className="h-11 shrink-0 rounded-full pointer-fine:sm:h-8"
                    aria-pressed={preset === entry}
                    onClick={() => selectPreset(entry)}
                  >
                    {t(`presets.${entry}`)}
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-sm font-medium">{t("presets.today")}</p>
            )}

            {tab !== "dailyZ" && fullAccess && preset === "custom" ? (
              <>
                <div>
                  <label htmlFor="reports-from" className="sr-only">
                    {t("from")}
                  </label>
                  <TextInput
                    id="reports-from"
                    type="date"
                    value={range.from}
                    max={range.to}
                    onChange={(event) =>
                      updateParams({ from: event.target.value })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="reports-to" className="sr-only">
                    {t("to")}
                  </label>
                  <TextInput
                    id="reports-to"
                    type="date"
                    value={range.to}
                    min={range.from}
                    onChange={(event) =>
                      updateParams({ to: event.target.value })
                    }
                  />
                </div>
              </>
            ) : null}

            {tab === "dailyZ" ? null : (
              <LazyInfoTip label={t("businessDayTipLabel")} className="mb-1 pointer-coarse:mb-0">
                {t("businessDayTip")}
              </LazyInfoTip>
            )}

            {tab === "dailyZ" || tab === "waste" ? null : (
              <ReportFilterBar
                key={branch.branchId}
                branchId={branch.branchId}
                tab={tab}
                kind={kind}
                filters={filters}
                effective={tabFilters}
                sort={tabSort}
                options={optionsQuery.data}
                optionsLoading={optionsQuery.isLoading}
                optionsError={optionsQuery.isError}
                fullAccess={fullAccess}
                validationError={validationError}
                onRetryOptions={() => void optionsQuery.refetch()}
                onChange={changeFilters}
                onSortChange={changeSort}
                onReplace={replaceFilters}
                onApplyView={applyView}
                onClear={clearFilters}
              />
            )}

            {tab === "hierarchy" || tab === "dailyZ" ? null : (
              <Button
                variant="outline"
                className="ml-auto h-11 max-sm:w-11 max-sm:px-0 pointer-fine:sm:h-9"
                disabled={
                  !enabled ||
                  !csvRangeOk ||
                  exportMutation.isPending ||
                  viewAsLock.locked
                }
                title={
                  viewAsLock.exportTitle ??
                  (csvRangeOk ? undefined : t("exportRangeTooLong"))
                }
                aria-describedby={
                  csvRangeOk ? undefined : "reports-export-hint"
                }
                onClick={() => exportMutation.mutate()}
              >
                {exportMutation.isPending ? <Spinner /> : <Download />}
                <span className="sr-only sm:not-sr-only">{t("exportCsv")}</span>
              </Button>
            )}
          </div>
          {businessDay.hour > 0 ? (
            <p className="text-xs text-muted-foreground">
              {t("businessDayCaption", {
                from: formatBusinessHour(businessDay.hour),
                to: formatBusinessHour(businessDay.hour - 1, 59),
              })}
            </p>
          ) : null}
        </div>
      ) : null}

      {csvRangeOk || tab === "hierarchy" || tab === "dailyZ" ? null : (
        <p
          id="reports-export-hint"
          className="-mt-3 text-xs text-muted-foreground print:hidden"
        >
          {t("exportRangeTooLong")}
        </p>
      )}

      {tab === "dailyZ" || tab === "discounts" || tab === "waste" ? null : fullAccess ? (
        <KpiStrip
          token={session.accessToken ?? null}
          branchId={branch.branchId}
          range={range}
          filters={tabFilters}
          enabled={enabled}
        />
      ) : (
        <section
          aria-label={t("statsAria")}
          aria-busy={salesQuery.isPlaceholderData}
          className={cn(
            "grid grid-cols-2 gap-4 transition-opacity xl:grid-cols-4",
            salesQuery.isPlaceholderData && "opacity-60",
          )}
        >
          <StatCard
            label={t("cardNetSales")}
            value={cardsFailed ? "-" : formatMoney(netSales)}
            icon={<Wallet />}
            isLoading={salesQuery.isLoading}
          />
          <StatCard
            label={t("cardTips")}
            value={cardsFailed ? "-" : formatMoney(totals?.tip ?? 0)}
            icon={<HandCoins />}
            isLoading={salesQuery.isLoading}
          />
          <StatCard
            label={t("cardBills")}
            value={cardsFailed ? "-" : String(billsCount)}
            icon={<Users />}
            isLoading={salesQuery.isLoading}
          />
          <StatCard
            label={t("cardAverageTicket")}
            value={cardsFailed ? "-" : formatMoney(averageTicket)}
            icon={<Receipt />}
            isLoading={salesQuery.isLoading}
          />
        </section>
      )}

      <TabBar
        tabs={tabs.map((entry) => ({
          id: entry,
          label:
            entry === "discounts" || entry === "waste"
              ? tViews(TAB_LABELS[entry])
              : t(TAB_LABELS[entry]),
        }))}
        value={tab}
        onChange={(entry) => updateParams({ tab: entry })}
        label={t("tabsLabel")}
        idPrefix="reports"
        className="print:hidden"
        panelId="reports-tabpanel"
      />

      <div
        role="tabpanel"
        id="reports-tabpanel"
        aria-labelledby={tabId("reports", tab)}
      >
      {tab === "dailyZ" ? (
        <DailyZTab
          key={branch.branchId}
          token={session.accessToken ?? null}
          branchId={branch.branchId}
          fullAccess={fullAccess}
          enabled={
            session.isClientReady &&
            Boolean(session.accessToken) &&
            businessDay.ready
          }
          startHour={businessDay.hour}
        />
      ) : !rangeIsValid ? (
        <InlineAlert role="alert" className="rounded-2xl px-4 py-3 text-sm">
          {rangeIsOrdered ? t("rangeTooLong") : t("invalidRange")}
        </InlineAlert>
      ) : tab === "sales" ? (
        <SalesTab
          query={salesQuery}
          token={session.accessToken ?? null}
          branchId={branch.branchId}
          isFiltered={filterCount > 0}
          onClearFilters={clearFilters}
        />
      ) : tab === "salesBy" ? (
        <SalesByTab
          key={branch.branchId}
          token={session.accessToken ?? null}
          branchId={branch.branchId}
          range={range}
          filters={tabFilters}
          enabled={enabled}
          fullAccess={fullAccess}
          view={salesByView}
          bucket={bucket}
          isFiltered={filterCount > 0}
          onClearFilters={clearFilters}
          onViewChange={(next) => updateParams({ by: next })}
          onBucketChange={(next) => updateParams({ bucket: next })}
        />
      ) : tab === "refunds" ? (
        <RefundsTab
          key={branch.branchId}
          token={session.accessToken ?? null}
          branchId={branch.branchId}
          range={range}
          filters={tabFilters}
          sort={tabSort}
          chips={refundChips}
          enabled={enabled}
          isFiltered={filterCount > 0}
          onClearFilters={clearFilters}
          onChipsChange={changeRefundChips}
        />
      ) : tab === "tips" ? (
        <TipsTab
          key={branch.branchId}
          token={session.accessToken ?? null}
          branchId={branch.branchId}
          range={range}
          filters={tabFilters}
          enabled={enabled}
          isFiltered={filterCount > 0}
          onClearFilters={clearFilters}
        />
      ) : tab === "openTabs" ? (
        <OpenTabsTab
          key={branch.branchId}
          token={session.accessToken ?? null}
          branchId={branch.branchId}
          range={range}
          filters={tabFilters}
          enabled={enabled}
          kind={openKind}
          isFiltered={filterCount > 0}
          onClearFilters={clearFilters}
          onKindChange={(next) => updateParams({ openKind: next })}
        />
      ) : tab === "discounts" ? (
        <DiscountsTab
          key={branch.branchId}
          token={session.accessToken ?? null}
          branchId={branch.branchId}
          range={range}
          filters={tabFilters}
          enabled={enabled}
          isFiltered={filterCount > 0}
          onClearFilters={clearFilters}
        />
      ) : tab === "waste" ? (
        <WasteTab
          key={branch.branchId}
          token={session.accessToken ?? null}
          branchId={branch.branchId}
          range={range}
          enabled={enabled}
        />
      ) : tab === "hierarchy" ? (
        <HierarchyTab
          key={branch.branchId}
          accessToken={session.accessToken ?? null}
          branchId={branch.branchId}
          range={range}
          filters={tabFilters}
          enabled={enabled}
          isFiltered={filterCount > 0}
          onClearFilters={clearFilters}
        />
      ) : (
        <PaymentsTab
          query={paymentsQuery}
          token={session.accessToken ?? null}
          branchId={branch.branchId}
          isFiltered={filterCount > 0}
          onClearFilters={clearFilters}
        />
      )}
      </div>
    </div>
  );
}
