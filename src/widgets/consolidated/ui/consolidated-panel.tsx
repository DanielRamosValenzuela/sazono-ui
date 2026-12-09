"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { Link } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/http-client";
import { consolidatedApi } from "@/shared/api/consolidated-api";
import { retryReportRequest } from "@/shared/api/reports-api";
import { formatMoney, intlNumberLocale } from "@/shared/lib/format";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import {
  CONSOLIDATED_PERIODS,
  type ConsolidatedPeriod,
  type ConsolidatedSummary,
  type ConsolidatedSummaryParams,
} from "@/shared/types/consolidated";
import { BarChart, BarList } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/empty-state";
import {
  CheckboxRow,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { downloadBlob } from "@/widgets/reports/ui/download-blob";
import { KpiCards, KpiCardsSkeleton } from "@/widgets/reports/ui/kpi-strip";
import { dayTick, formatDateKey, formatPercent } from "@/widgets/reports/ui/report-format";
import { addDays, rangeDays } from "@/widgets/reports/ui/report-range";
import { ConsolidatedBranchPicker } from "./consolidated-branch-picker";
import { ConsolidatedBranchTable } from "./consolidated-branch-table";
import { ConsolidatedStatus } from "./consolidated-status";
import { Card } from "@/components/ui/card";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

const MAX_RANGE_DAYS = 92;

type PeriodChoice = ConsolidatedPeriod | "custom";

function isPeriodChoice(value: string): value is PeriodChoice {
  return value === "custom" || CONSOLIDATED_PERIODS.some((p) => p === value);
}

export function ConsolidatedPanel() {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("Consolidated");
  const tReports = useTranslations("Reports");
  const locale = useLocale();
  const session = useAdminSession();
  const admins = useMemo(
    () =>
      [...session.selectableAdminBranches].sort((left, right) =>
        left.branchName.localeCompare(right.branchName),
      ),
    [session.selectableAdminBranches],
  );
  const [period, setPeriod] = useState<PeriodChoice>("today");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [compare, setCompare] = useState(false);
  const [excluded, setExcluded] = useState<string[]>([]);

  const selectedIds = admins
    .map((branch) => branch.branchId)
    .filter((id) => !excluded.includes(id));
  const effectiveExcluded = selectedIds.length === 0 ? [] : excluded;
  const branchIdsParam =
    effectiveExcluded.length === 0 ? undefined : [...selectedIds].sort().join(",");

  const rangeIssue =
    period !== "custom"
      ? null
      : !customFrom || !customTo
        ? "rangeIncomplete"
        : customFrom > customTo
          ? "rangeInvalid"
          : rangeDays(customFrom, customTo) > MAX_RANGE_DAYS
            ? "rangeTooLong"
            : null;

  const params: ConsolidatedSummaryParams = {
    ...(period === "custom"
      ? { from: customFrom, to: customTo }
      : { period }),
    branchIds: branchIdsParam,
    compare,
  };
  const canQuery =
    session.isClientReady &&
    Boolean(session.accessToken) &&
    admins.length >= 2 &&
    !rangeIssue;

  const summaryQuery = useQuery({
    queryKey: [
      "admin",
      "consolidated",
      "summary",
      period,
      customFrom,
      customTo,
      branchIdsParam ?? "all",
      compare,
    ],
    enabled: canQuery,
    placeholderData: keepPreviousData,
    retry: retryReportRequest,
    queryFn: () => consolidatedApi.getSummary(session.accessToken!, params),
  });
  const summary = summaryQuery.data;

  const csvMutation = useMutation({
    mutationFn: () =>
      consolidatedApi.downloadSummaryCsv(
        session.accessToken!,
        { ...params, compare: false },
        locale,
      ),
    onSuccess: (blob) =>
      downloadBlob(blob, `consolidado_${summary!.from}_${summary!.to}.csv`),
    onError: (error) => toast.error(apiErrorMessage(error)),
  });

  if (!session.isClientReady) {
    return null;
  }

  if (admins.length < 2) {
    return (
      <Card variant="plain" className="p-6">
        <h1 className="sr-only">{t("title")}</h1>
        <EmptyState
          title={t("singleTitle")}
          description={t("singleDescription")}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/admin"
                className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
              >
                {t("singleCtaOverview")}
              </Link>
              {session.isRestaurantOwner ? (
                <Link
                  href="/admin/branches"
                  className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-card px-6 text-sm font-medium transition-colors hover:bg-muted"
                >
                  {t("singleCtaBranches")}
                </Link>
              ) : null}
            </div>
          }
        />
      </Card>
    );
  }

  const serverMissing =
    summaryQuery.error instanceof ApiError && summaryQuery.error.status === 404;

  const header = (
    <header>
      <h1 className="font-heading text-3xl font-bold tracking-tight">
        {t("title")}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
        {t("description")}
      </p>
    </header>
  );

  if (serverMissing) {
    return (
      <div className="space-y-8">
        {header}
        <InlineAlert tone="info" className="rounded-2xl px-4 py-3 text-sm">
          {t("unavailableServer")}
        </InlineAlert>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {header}

      <Card
        aria-label={t("periodLabel")}
        variant="plain"
        as="section"
        className="space-y-5 p-6"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-56">
            <label htmlFor="consolidated-period" className="sr-only">
              {t("periodLabel")}
            </label>
            <SelectInput
              id="consolidated-period"
              value={period}
              onChange={(event) => {
                if (isPeriodChoice(event.target.value)) {
                  setPeriod(event.target.value);
                }
              }}
            >
              {CONSOLIDATED_PERIODS.map((value) => (
                <option key={value} value={value}>
                  {t(`period.${value}`)}
                </option>
              ))}
              <option value="custom">{t("period.custom")}</option>
            </SelectInput>
          </div>

          {period === "custom" ? (
            <>
              <div>
                <label htmlFor="consolidated-from" className="sr-only">
                  {t("fromLabel")}
                </label>
                <TextInput
                  id="consolidated-from"
                  type="date"
                  value={customFrom}
                  max={customTo || undefined}
                  min={customTo ? addDays(customTo, 1 - MAX_RANGE_DAYS) : undefined}
                  onChange={(event) => setCustomFrom(event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="consolidated-to" className="sr-only">
                  {t("toLabel")}
                </label>
                <TextInput
                  id="consolidated-to"
                  type="date"
                  value={customTo}
                  min={customFrom || undefined}
                  max={
                    customFrom
                      ? addDays(customFrom, MAX_RANGE_DAYS - 1)
                      : undefined
                  }
                  onChange={(event) => setCustomTo(event.target.value)}
                />
              </div>
            </>
          ) : null}

          <CheckboxRow className="w-full sm:w-auto">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-primary"
              checked={compare}
              onChange={(event) => setCompare(event.target.checked)}
            />
            <span>{t("compareLabel")}</span>
          </CheckboxRow>

          <Button
            type="button"
            variant="outline"
            className="h-11 w-full sm:ml-auto sm:w-auto"
            title={viewAsLock.exportTitle}
            disabled={
              Boolean(rangeIssue) ||
              !summary ||
              csvMutation.isPending ||
              viewAsLock.locked
            }
            onClick={() => csvMutation.mutate()}
          >
            {csvMutation.isPending ? (
              <Spinner className="size-4" />
            ) : (
              <Download aria-hidden="true" />
            )}
            {t("downloadCsv")}
          </Button>
        </div>

        <ConsolidatedBranchPicker
          branches={admins}
          excluded={effectiveExcluded}
          onChange={setExcluded}
        />
      </Card>

      {rangeIssue ? (
        <InlineAlert tone="info" className="rounded-2xl px-4 py-3 text-sm">
          {t(rangeIssue, { days: MAX_RANGE_DAYS })}
        </InlineAlert>
      ) : null}

      {summary && !summary.coversAllBranches ? (
        <InlineAlert tone="info" className="rounded-2xl px-4 py-3 text-sm">
          {effectiveExcluded.length > 0
            ? t("subsetNotice")
            : t("partialNotice", { count: summary.branches.length })}
        </InlineAlert>
      ) : null}

      {summary?.windowsDiffer ? (
        <InlineAlert tone="info" className="rounded-2xl px-4 py-3 text-sm">
          {t("windowsDifferNotice")}
        </InlineAlert>
      ) : null}

      {summaryQuery.isError && !rangeIssue ? (
        <InlineAlert className="flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-sm">
          <span>{apiErrorMessage(summaryQuery.error, t("loadError"))}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void summaryQuery.refetch()}
          >
            {tReports("retry")}
          </Button>
        </InlineAlert>
      ) : null}

      {summary ? (
        <>
          <KpiCards
            data={{
              current: summary.totals.current,
              previous: summary.totals.previous,
              delta: summary.totals.delta,
              previousRange: summary.previousRange,
            }}
            isPlaceholderData={summaryQuery.isPlaceholderData}
          />
          <SummaryBody summary={summary} />
        </>
      ) : summaryQuery.isPending && canQuery ? (
        <>
          <KpiCardsSkeleton />
          <Skeleton className="h-56 w-full rounded-3xl" />
        </>
      ) : null}

      <ConsolidatedStatus
        token={session.accessToken ?? null}
        branchIds={branchIdsParam}
        enabled={admins.length >= 2}
      />
    </div>
  );
}

function SummaryBody({ summary }: { summary: ConsolidatedSummary }) {
  const t = useTranslations("Consolidated");
  const tMethods = useTranslations("Reports.methods");
  const locale = useLocale();
  const methods = summary.totals.methods.filter((row) => Number(row.net) > 0);
  const daily = summary.totals.daily;
  const empty = summary.totals.current.bills === 0;

  return (
    <>
      <ConsolidatedBranchTable data={summary} />

      {empty ? (
        <EmptyState
          title={t("emptyPeriodTitle")}
          description={t("emptyPeriodDescription")}
        />
      ) : (
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <Card variant="plain" className="p-6">
            <h2 className="text-lg font-semibold">{t("methodsTitle")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("methodsDescription")}
            </p>
            <div className="mt-5">
              <BarList
                data={methods.map((row) => ({
                  label: tMethods.has(row.method)
                    ? tMethods(row.method)
                    : row.label,
                  value: Number(row.net),
                  detail: formatPercent(row.share, locale),
                }))}
                formatValue={(value) => formatMoney(value)}
                emptyLabel={t("noData")}
              />
            </div>
          </Card>
          {daily.length > 1 ? (
            <Card variant="plain" className="p-6">
              <h2 className="text-lg font-semibold">{t("dailyTitle")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("dailyDescription")}
              </p>
              <div className="mt-6">
                <BarChart
                  data={daily.map((point) => ({
                    label: dayTick(point.date, true),
                    hint: formatDateKey(point.date, locale),
                    value: Number(point.netSales),
                  }))}
                  formatValue={(value) =>
                    new Intl.NumberFormat(intlNumberLocale(locale), {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    }).format(value)
                  }
                  emptyLabel={t("noData")}
                />
              </div>
            </Card>
          ) : null}
        </section>
      )}
    </>
  );
}
