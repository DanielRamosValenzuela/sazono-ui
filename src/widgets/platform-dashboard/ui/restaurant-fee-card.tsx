"use client";

import { Receipt } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { adminApi } from "@/shared/api/admin-api";
import { formatAppDateTime, formatMoney, intlNumberLocale } from "@/shared/lib/format";
import type { RestaurantFeeStatus } from "@/shared/types/analytics";
import { EmptyState } from "@/shared/ui/empty-state";
import { InsightCard } from "./insight-card";

const STATUS_VARIANT: Record<RestaurantFeeStatus, "info" | "success" | "neutral"> = {
  ISSUED: "info",
  PAID: "success",
  WAIVED: "neutral",
  VOID: "neutral",
};

export const feeSummaryKey = (restaurantId: string) =>
  ["admin", "restaurants", "fee-summary", restaurantId] as const;

type RestaurantFeeCardProps = {
  accessToken: string;
  restaurantId: string;
  currency: string;
};

export function RestaurantFeeCard({
  accessToken,
  restaurantId,
  currency,
}: RestaurantFeeCardProps) {
  const t = useTranslations("RestaurantDetail");
  const locale = useLocale();
  const query = useQuery({
    queryKey: feeSummaryKey(restaurantId),
    queryFn: () => adminApi.getRestaurantFeeSummary(accessToken, restaurantId),
  });
  const items = query.data?.items ?? [];
  const percent = new Intl.NumberFormat(intlNumberLocale(locale), {
    style: "percent",
    maximumFractionDigits: 2,
  });

  return (
    <InsightCard
      title={t("fees.title")}
      description={t("fees.description")}
      isLoading={query.isPending}
      isError={query.isError}
      errorMessage={t("fees.loadError")}
      onRetry={() => void query.refetch()}
    >
      {items.length === 0 ? (
        <EmptyState
          icon={<Receipt />}
          description={t("fees.empty")}
          className="px-4 py-6"
        />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.period}
              className="rounded-2xl border border-border/70 bg-background/60 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold first-letter:uppercase">
                  {formatAppDateTime(`${item.period}-01T12:00:00Z`, locale, {
                    month: "long",
                    year: "numeric",
                  })}
                </p>
                <Badge variant={STATUS_VARIANT[item.status] ?? "neutral"}>
                  {t.has(`fees.status.${item.status}`)
                    ? t(`fees.status.${item.status}`)
                    : item.status}
                </Badge>
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div className="min-w-0">
                  <dt className="text-muted-foreground">{t("fees.netSales")}</dt>
                  <dd className="mt-0.5 text-sm font-medium break-words tabular-nums">
                    {formatMoney(item.netSales, currency)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-muted-foreground">{t("fees.rate")}</dt>
                  <dd className="mt-0.5 text-sm font-medium tabular-nums">
                    {percent.format(item.feeBps / 10000)}
                  </dd>
                </div>
                {Number(item.carryOver) !== 0 ? (
                  <div className="min-w-0">
                    <dt className="text-muted-foreground">{t("fees.carryOver")}</dt>
                    <dd className="mt-0.5 text-sm font-medium break-words tabular-nums">
                      {formatMoney(item.carryOver, currency)}
                    </dd>
                  </div>
                ) : null}
                <div className="min-w-0">
                  <dt className="text-muted-foreground">{t("fees.amount")}</dt>
                  <dd className="mt-0.5 text-sm font-semibold break-words tabular-nums">
                    {formatMoney(item.feeAmount, currency)}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </InsightCard>
  );
}
