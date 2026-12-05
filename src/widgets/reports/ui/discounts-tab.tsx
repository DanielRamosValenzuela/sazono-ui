"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { reportsApi, retryReportRequest } from "@/shared/api/reports-api";
import { formatAppDateTime, formatMoney } from "@/shared/lib/format";
import type {
  DiscountGroupTotal,
  DiscountReportRow,
  ReportFilters,
} from "@/shared/types/reports";
import { StatCard } from "@/shared/ui/stat-card";
import { DataList, type DataColumn } from "./data-list";
import { ReportQueryState } from "./report-parts";
import type { DateRange } from "./report-range";

type DiscountsTabProps = {
  token: string | null;
  branchId: string;
  range: DateRange;
  filters: ReportFilters;
  enabled: boolean;
  isFiltered: boolean;
  onClearFilters: () => void;
};

export function DiscountsTab({
  token,
  branchId,
  range,
  filters,
  enabled,
  isFiltered,
  onClearFilters,
}: DiscountsTabProps) {
  const t = useTranslations("ReportsSavedViews");
  const tr = useTranslations("Reports");
  const tDiscounts = useTranslations("Discounts");
  const locale = useLocale();
  const query = useQuery({
    queryKey: ["reports", "discounts", branchId, range.from, range.to, filters],
    enabled: enabled && Boolean(token),
    placeholderData: keepPreviousData,
    retry: retryReportRequest,
    queryFn: () =>
      reportsApi.getDiscounts(token!, branchId, { ...range, filters }),
  });
  const data = query.data;
  const isEmpty =
    !data ||
    (data.rows.length === 0 &&
      data.totals.count + data.totals.voidedCount === 0);

  const reasonLabel = (code: string) =>
    tDiscounts.has(`reasons.${code}`) ? tDiscounts(`reasons.${code}`) : code;

  const groupColumns = (
    label: string,
    name: (row: DiscountGroupTotal) => string,
    withAlert: boolean,
  ): DataColumn<DiscountGroupTotal>[] => [
    {
      id: "name",
      label,
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <span className="break-words">{name(row)}</span>
          {withAlert && row.alert ? (
            <Badge variant="destructive">{t("discRepeatAlert")}</Badge>
          ) : null}
        </div>
      ),
    },
    {
      id: "count",
      label: t("discCount"),
      align: "right",
      cell: (row) => row.count,
    },
    {
      id: "amount",
      label: tr("colAmount"),
      align: "right",
      cell: (row) => formatMoney(row.amount),
    },
  ];

  const detailColumns: DataColumn<DiscountReportRow>[] = [
    {
      id: "date",
      label: tr("colDate"),
      cell: (row) =>
        formatAppDateTime(row.createdAt, locale, {
          dateStyle: "short",
          timeStyle: "short",
        }),
    },
    {
      id: "order",
      label: tr("colOrder"),
      cell: (row) => row.orderNumber || "-",
    },
    { id: "table", label: tr("colTable"), cell: (row) => row.table },
    {
      id: "line",
      label: t("colLine"),
      cell: (row) => (
        <span className="block max-w-56 break-words whitespace-normal">
          {row.line ?? t("discWholeBill")}
        </span>
      ),
    },
    {
      id: "reason",
      label: tr("colReason"),
      cell: (row) => (
        <div className="min-w-0 max-w-64 whitespace-normal">
          <span className="break-words">{reasonLabel(row.reasonCode)}</span>
          {row.reasonText ? (
            <span className="block text-xs font-normal break-words text-muted-foreground">
              {row.reasonText}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      id: "discount",
      label: tr("colDiscount"),
      align: "right",
      cell: (row) =>
        row.type === "PERCENT" ? `${row.value}%` : formatMoney(row.value),
    },
    {
      id: "amount",
      label: tr("colAmount"),
      align: "right",
      cell: (row) => formatMoney(row.amount),
    },
    {
      id: "appliedBy",
      label: t("colAppliedBy"),
      cell: (row) => row.appliedBy ?? "-",
    },
    {
      id: "approvedBy",
      label: t("colApprovedBy"),
      cell: (row) => row.approvedBy ?? "-",
    },
    {
      id: "status",
      label: tr("colStatus"),
      cell: (row) =>
        row.voided || row.highPercent ? (
          <div className="flex flex-col items-start gap-1">
            {row.voided ? (
              <>
                <Badge variant="secondary">{t("discVoidedBadge")}</Badge>
                {row.voidReason ? (
                  <span className="text-xs font-normal break-words text-muted-foreground">
                    {row.voidReason}
                  </span>
                ) : null}
              </>
            ) : null}
            {row.highPercent ? (
              <Badge variant="destructive">{t("discHighPercent")}</Badge>
            ) : null}
          </div>
        ) : (
          "-"
        ),
    },
  ];

  return (
    <ReportQueryState
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      isEmpty={isEmpty}
      isRefreshing={query.isPlaceholderData}
      isFiltered={isFiltered}
      onClearFilters={onClearFilters}
      onRetry={() => void query.refetch()}
    >
      {data ? (
        <div className="space-y-6">
          <section
            aria-label={t("discSummary")}
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <StatCard
              label={t("discTotal")}
              value={formatMoney(data.totals.amount)}
            />
            <StatCard
              label={t("discCount")}
              value={String(data.totals.count)}
            />
            <StatCard
              label={t("discVoidedCount")}
              value={String(data.totals.voidedCount)}
            />
          </section>

          {data.truncated ? (
            <p role="status" className="text-sm text-muted-foreground">
              {t("discTruncated", {
                count: data.rows.length,
                total: data.totalRows ?? data.rows.length,
              })}
            </p>
          ) : null}

          {data.byReason.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">{t("discByReason")}</h3>
              <DataList
                label={t("discByReason")}
                columns={groupColumns(
                  tr("colReason"),
                  (row) => reasonLabel(row.key),
                  false,
                )}
                rows={data.byReason}
                rowKey={(row) => row.key}
              />
            </section>
          ) : null}

          {data.byCashier.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">{t("discByCashier")}</h3>
              <DataList
                label={t("discByCashier")}
                columns={groupColumns(
                  tr("colCashier"),
                  (row) => row.label,
                  true,
                )}
                rows={data.byCashier}
                rowKey={(row) => row.key}
              />
            </section>
          ) : null}

          {data.byApprover.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">{t("discByApprover")}</h3>
              <DataList
                label={t("discByApprover")}
                columns={groupColumns(
                  t("colApprovedBy"),
                  (row) => row.label,
                  false,
                )}
                rows={data.byApprover}
                rowKey={(row) => row.key}
              />
            </section>
          ) : null}

          <section className="space-y-2">
            <h3 className="text-sm font-semibold">{t("discDetail")}</h3>
            <DataList
              label={t("discDetail")}
              columns={detailColumns}
              rows={data.rows}
              rowKey={(row) => row.id}
            />
          </section>
        </div>
      ) : null}
    </ReportQueryState>
  );
}
