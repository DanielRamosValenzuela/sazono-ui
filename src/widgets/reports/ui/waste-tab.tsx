"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { reportsApi, retryReportRequest } from "@/shared/api/reports-api";
import { formatMoney } from "@/shared/lib/format";
import type { WasteReportRow } from "@/shared/types/reports";
import { StatCard } from "@/shared/ui/stat-card";
import { DataList, type DataColumn } from "./data-list";
import { ReportQueryState } from "./report-parts";
import type { DateRange } from "./report-range";

type WasteTabProps = {
  token: string | null;
  branchId: string;
  range: DateRange;
  enabled: boolean;
};

type StationRow = { station: string; quantity: number; amount: string };

export function WasteTab({ token, branchId, range, enabled }: WasteTabProps) {
  const t = useTranslations("ReportsSavedViews");
  const tr = useTranslations("Reports");
  const query = useQuery({
    queryKey: ["reports", "waste", branchId, range.from, range.to],
    enabled: enabled && Boolean(token),
    placeholderData: keepPreviousData,
    retry: retryReportRequest,
    queryFn: () => reportsApi.getWaste(token!, branchId, { ...range }),
  });
  const data = query.data;

  const stationColumns: DataColumn<StationRow>[] = [
    { id: "station", label: t("colStation"), cell: (row) => row.station },
    {
      id: "quantity",
      label: tr("colQuantity"),
      align: "right",
      cell: (row) => row.quantity,
    },
    {
      id: "amount",
      label: tr("colAmount"),
      align: "right",
      cell: (row) => formatMoney(row.amount),
    },
  ];

  const productColumns: DataColumn<WasteReportRow>[] = [
    {
      id: "product",
      label: t("colProduct"),
      cell: (row) => <span className="break-words">{row.itemName}</span>,
    },
    { id: "station", label: t("colStation"), cell: (row) => row.station },
    {
      id: "quantity",
      label: tr("colQuantity"),
      align: "right",
      cell: (row) => row.quantity,
    },
    {
      id: "amount",
      label: tr("colAmount"),
      align: "right",
      cell: (row) => formatMoney(row.amount),
    },
    {
      id: "refunds",
      label: t("colRefundsCount"),
      align: "right",
      cell: (row) => row.refunds,
    },
  ];

  return (
    <ReportQueryState
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      isEmpty={!data || data.rows.length === 0}
      isRefreshing={query.isPlaceholderData}
      onRetry={() => void query.refetch()}
    >
      {data ? (
        <div className="space-y-6">
          <p className="text-sm text-muted-foreground">{t("wasteHint")}</p>

          <section
            aria-label={t("wasteSummary")}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <StatCard
              label={t("wasteQuantity")}
              value={String(data.totals.quantity)}
            />
            <StatCard
              label={t("wasteAmount")}
              value={formatMoney(data.totals.amount)}
            />
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold">{t("wasteByStation")}</h3>
            <DataList
              label={t("wasteByStation")}
              columns={stationColumns}
              rows={data.byStation}
              rowKey={(row) => row.station}
            />
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold">{t("wasteByProduct")}</h3>
            <DataList
              label={t("wasteByProduct")}
              columns={productColumns}
              rows={data.rows}
              rowKey={(row) => `${row.station}:${row.itemName}`}
            />
          </section>
        </div>
      ) : null}
    </ReportQueryState>
  );
}
