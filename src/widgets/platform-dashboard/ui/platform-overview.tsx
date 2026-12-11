"use client";

import { useQuery } from "@tanstack/react-query";
import { Banknote, FileText, Inbox, MapPin, Percent, Store, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { adminApi } from "@/shared/api/admin-api";
import { formatMoney, intlNumberLocale } from "@/shared/lib/format";
import { BarChart, BarList } from "@/shared/ui/charts";
import { StatCard } from "@/shared/ui/stat-card";
import { Link } from "@/i18n/navigation";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { Card } from "@/components/ui/card";

function formatMonthLabel(month: string, locale: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { month: "short" }).format(
    new Date(year, monthNumber - 1, 1)
  );
}

export function PlatformOverview() {
  const t = useTranslations("PlatformOverview");
  const locale = useLocale();
  const { accessToken, isClientReady, isPlatformSupport } = useAdminSession();

  const metricsQuery = useQuery({
    queryKey: ["admin", "platform-metrics"],
    enabled: isClientReady && Boolean(accessToken),
    queryFn: () => adminApi.getPlatformMetrics(accessToken!),
  });

  const metrics = metricsQuery.data;
  const totals = metrics?.totals;
  const hasBillingMetrics =
    metricsQuery.isLoading || totals?.lastClosedMonthFee !== undefined;
  const feePeriod = totals?.lastClosedMonthPeriod
    ? formatMonthLabel(totals.lastClosedMonthPeriod, locale)
    : null;
  const compact = new Intl.NumberFormat(intlNumberLocale(locale), {
    notation: "compact",
    maximumFractionDigits: 1,
  });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {t("title")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t("description")}
        </p>
      </header>

      {metricsQuery.isError ? (
        <InlineAlert className="rounded-2xl px-4 py-3 text-sm">
          {t("loadError")}
        </InlineAlert>
      ) : null}

      <section
        data-tour="platform-stats"
        aria-label={t("statsAria")}
        className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label={t("restaurants")}
          value={String(metrics?.totals.restaurants ?? "—")}
          hint={
            metrics
              ? t("activeRestaurants", {
                  count: metrics.totals.activeRestaurants,
                })
              : undefined
          }
          icon={<Store />}
          isLoading={metricsQuery.isLoading}
        />
        <StatCard
          label={t("branches")}
          value={String(metrics?.totals.branches ?? "—")}
          icon={<MapPin />}
          isLoading={metricsQuery.isLoading}
        />
        <StatCard
          label={t("staff")}
          value={String(metrics?.totals.staffUsers ?? "—")}
          icon={<Users />}
          isLoading={metricsQuery.isLoading}
        />
        <StatCard
          label={t("processedTotal")}
          value={
            metrics ? formatMoney(metrics.totals.paymentsAmount) : "—"
          }
          hint={
            metrics
              ? t("paymentsCount", { count: metrics.totals.paymentsCount })
              : undefined
          }
          icon={<Banknote />}
          isLoading={metricsQuery.isLoading}
        />
      </section>

      {hasBillingMetrics ? (
        <section
          aria-label={t("businessAria")}
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {isPlatformSupport ? null : (
            <>
              <StatCard
                label={t("lastMonthFee")}
                value={
                  totals?.lastClosedMonthFee !== undefined
                    ? formatMoney(totals.lastClosedMonthFee)
                    : "—"
                }
                hint={
                  feePeriod
                    ? t("lastMonthFeeHint", { month: feePeriod })
                    : undefined
                }
                icon={<Percent />}
                isLoading={metricsQuery.isLoading}
              />
              <StatCard
                label={t("pendingStatements")}
                value={String(totals?.pendingStatementsCount ?? "—")}
                hint={t("pendingStatementsHint")}
                footer={
                  <Link
                    href="/admin/billing"
                    className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {t("pendingStatementsLink")}
                  </Link>
                }
                icon={<FileText />}
                isLoading={metricsQuery.isLoading}
              />
            </>
          )}
          <div data-tour="platform-leads">
            <StatCard
              label={t("newLeads")}
              value={String(totals?.newLeadsCount ?? "—")}
              footer={
                <Link
                  href="/admin/leads"
                  className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline"
                >
                  {t("newLeadsLink")}
                </Link>
              }
              icon={<Inbox />}
              isLoading={metricsQuery.isLoading}
              className="h-full"
            />
          </div>
        </section>
      ) : null}

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card variant="plain" className="p-6">
          <h2 className="text-lg font-semibold">{t("monthlyTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("monthlyDescription")}
          </p>
          <div className="mt-6">
            {metricsQuery.isLoading ? (
              <Skeleton className="h-56 w-full" />
            ) : (
              <BarChart
                data={(metrics?.monthlyPayments ?? []).map((point) => ({
                  label: formatMonthLabel(point.month, locale),
                  hint: point.month,
                  value: Number(point.amount),
                }))}
                formatValue={(value) => compact.format(value)}
                emptyLabel={t("noData")}
              />
            )}
          </div>
        </Card>

        <Card variant="plain" className="p-6">
          <h2 className="text-lg font-semibold">{t("topTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("topDescription")}
          </p>
          <div className="mt-6">
            {metricsQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <BarList
                data={(metrics?.topRestaurants ?? []).map((entry) => ({
                  label: entry.name,
                  value: Number(entry.amount),
                  detail: t("paymentsShort", { count: entry.count }),
                }))}
                formatValue={(value) => formatMoney(value)}
                emptyLabel={t("noData")}
              />
            )}
          </div>
        </Card>
      </section>
    </div>
  );
}
