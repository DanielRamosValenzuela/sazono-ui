"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { StatCard } from "@/shared/ui/stat-card";
import { ArrowDown, ArrowUp, ChevronDown, CircleAlert, Minus } from "lucide-react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { reportsApi, retryReportRequest } from "@/shared/api/reports-api";
import { formatMoney, intlNumberLocale } from "@/shared/lib/format";
import type {
  KpiBlock,
  KpiDelta,
  KpiKey,
  ReportFilters,
  SummaryKpisResponse,
} from "@/shared/types/reports";
import { formatDateKey, formatDecimal, formatPercent } from "./report-format";
import type { DateRange } from "./report-range";
import { InlineAlert } from "@/shared/ui/inline-alert";

type KpiStripProps = {
  token: string | null;
  branchId: string;
  range: DateRange;
  filters: ReportFilters;
  enabled: boolean;
};

type KpiDefinition = {
  key: KpiKey;
  label: string;
  format: (block: KpiBlock, locale: string) => string;
};

const KPI_DEFINITIONS: KpiDefinition[] = [
  {
    key: "netSales",
    label: "cardNetSales",
    format: (b) => formatMoney(b.netSales),
  },
  { key: "tips", label: "cardTips", format: (b) => formatMoney(b.tips) },
  { key: "bills", label: "cardBills", format: (b) => String(b.bills) },
  {
    key: "averageTicket",
    label: "cardAverageTicket",
    format: (b) => formatMoney(b.averageTicket),
  },
  { key: "guests", label: "kpiGuests", format: (b) => String(b.guests) },
  {
    key: "tablesTurnover",
    label: "kpiTurnover",
    format: (b, locale) =>
      b.tablesTurnover === null ? "—" : formatDecimal(b.tablesTurnover, locale),
  },
];

const MONEY_KPI_KEYS: KpiKey[] = ["netSales", "tips", "averageTicket"];

export function Delta({
  delta,
  locale,
  money,
}: {
  delta: KpiDelta;
  locale: string;
  money: boolean;
}) {
  const t = useTranslations("Reports");
  const direction = Math.sign(Number(delta.absolute));
  const Icon = direction > 0 ? ArrowUp : direction < 0 ? ArrowDown : Minus;
  const text =
    delta.percent !== null
      ? formatPercent(delta.percent, locale, true)
      : money
        ? `${direction > 0 ? "+" : direction < 0 ? "-" : ""}${formatMoney(
            Math.abs(Number(delta.absolute)),
          )}`
        : new Intl.NumberFormat(intlNumberLocale(locale), {
            signDisplay: "exceptZero",
          }).format(Number(delta.absolute));

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums",
        direction > 0 && "text-emerald-700 dark:text-emerald-400",
        direction < 0 && "text-destructive",
        direction === 0 && "text-muted-foreground",
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      <span>{text}</span>
      <span className="sr-only">{t("kpiDeltaSr")}</span>
    </span>
  );
}

export function KpiStrip({
  token,
  branchId,
  range,
  filters,
  enabled,
}: KpiStripProps) {
  const t = useTranslations("Reports");
  const query = useQuery({
    queryKey: ["reports", "kpis", branchId, range.from, range.to, filters],
    enabled: enabled && Boolean(token),
    placeholderData: keepPreviousData,
    retry: retryReportRequest,
    queryFn: () =>
      reportsApi.getSummaryKpis(token!, branchId, { ...range, filters }, true),
  });
  const data = query.data;

  if (query.isError) {
    return (
      <InlineAlert
        role="alert"
        tone="danger"
        className="flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-sm text-foreground"
      >
        <CircleAlert className="size-4 text-destructive" aria-hidden="true" />
        <span className="text-destructive">{t("kpiError")}</span>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void query.refetch()}
        >
          {t("retry")}
        </Button>
      </InlineAlert>
    );
  }

  if (!data) {
    if (!query.isPending) {
      return null;
    }

    return <KpiCardsSkeleton />;
  }

  return <KpiCards data={data} isPlaceholderData={query.isPlaceholderData} />;
}

type KpiCardsData = Pick<
  SummaryKpisResponse,
  "current" | "previous" | "delta" | "previousRange"
>;

export function KpiCardsSkeleton() {
  const t = useTranslations("Reports");

  return (
    <div className="space-y-2" aria-busy="true">
      <section
        aria-label={t("statsAria")}
        className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3"
      >
        {KPI_DEFINITIONS.map((definition, index) => (
          <Skeleton
            key={definition.key}
            className={cn(
              "h-36 w-full rounded-3xl sm:h-28",
              index >= 2 && "hidden sm:block",
            )}
          />
        ))}
      </section>
      <Skeleton className="h-10 w-full rounded-full sm:hidden" />
      <Skeleton className="h-4 w-48" />
    </div>
  );
}

export function KpiCards({
  data,
  isPlaceholderData,
}: {
  data: KpiCardsData;
  isPlaceholderData: boolean;
}) {
  const t = useTranslations("Reports");
  const locale = useLocale();
  const [showAll, setShowAll] = useState(false);
  const { current, previous, delta, previousRange } = data;

  return (
    <div className="space-y-2">
      <section
        aria-label={t("statsAria")}
        aria-busy={isPlaceholderData}
        className={cn(
          "stagger grid grid-cols-2 gap-3 transition-opacity sm:gap-4 xl:grid-cols-3",
          isPlaceholderData && "opacity-60",
        )}
      >
        {KPI_DEFINITIONS.map((definition, index) => {
          const keyDelta = delta?.[definition.key] ?? null;
          const hasRefunds =
            definition.key === "netSales" && Number(current.refunded) !== 0;

          return (
            <StatCard
              size="xs"
              key={definition.key}
              className={cn(index >= 2 && !showAll && "hidden sm:block")}
              label={t(definition.label)}
              value={definition.format(current, locale)}
              footer={
                <div className="space-y-0.5">
                  {keyDelta && previous ? (
                    <div className="flex flex-wrap items-center gap-x-2">
                      <Delta
                        delta={keyDelta}
                        locale={locale}
                        money={MONEY_KPI_KEYS.includes(definition.key)}
                      />
                      <span>
                        {t("kpiPrevious", {
                          value: definition.format(previous, locale),
                        })}
                      </span>
                    </div>
                  ) : null}
                  {hasRefunds ? (
                    <p>
                      {t("kpiGrossRefunded", {
                        gross: formatMoney(current.grossSales),
                        refunded: formatMoney(current.refunded),
                      })}
                    </p>
                  ) : null}
                </div>
              }
            />
          );
        })}
      </section>
      <Button
        variant="outline"
        size="sm"
        className="h-10 w-full rounded-full sm:hidden"
        aria-expanded={showAll}
        onClick={() => setShowAll((open) => !open)}
      >
        {showAll ? t("kpiShowLess") : t("kpiShowAll")}
        <ChevronDown
          className={cn("transition-transform", showAll && "rotate-180")}
          aria-hidden="true"
        />
      </Button>
      {previousRange ? (
        <p className="text-xs text-muted-foreground">
          {t("kpiCompareCaption", {
            from: formatDateKey(previousRange.from, locale),
            to: formatDateKey(previousRange.to, locale),
          })}
        </p>
      ) : null}
    </div>
  );
}
