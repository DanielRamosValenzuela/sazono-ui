"use client";

import { CheckCircle2, TriangleAlert } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { adminApi } from "@/shared/api/admin-api";
import { formatAppDateTime } from "@/shared/lib/format";
import type { AttentionItem } from "@/shared/types/analytics";
import { EmptyState } from "@/shared/ui/empty-state";
import { groupRestaurantAttention } from "../lib/restaurant-attention";
import { InsightCard } from "./insight-card";

const DATE_TIME = { dateStyle: "medium", timeStyle: "short" } as const;

export const attentionKey = (restaurantId: string) =>
  ["admin", "restaurants", "attention", restaurantId] as const;

type RestaurantAttentionCardProps = {
  accessToken: string;
  restaurantId: string;
};

export function RestaurantAttentionCard({
  accessToken,
  restaurantId,
}: RestaurantAttentionCardProps) {
  const t = useTranslations("RestaurantDetail");
  const tAttention = useTranslations("RestaurantOverview.attention");
  const locale = useLocale();
  const query = useQuery({
    queryKey: attentionKey(restaurantId),
    queryFn: () => adminApi.getRestaurantAttention(accessToken, restaurantId),
  });
  const data = query.data;
  const groups = data ? groupRestaurantAttention(data) : null;
  const date = (value: string | null) =>
    value ? formatAppDateTime(value, locale, DATE_TIME) : t("attention.none");

  const items = (list: AttentionItem[]) => (
    <ul className="mt-2 space-y-2">
      {list.map((item) => (
        <li key={item.kind} className="flex items-start gap-2 text-sm">
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0 text-warning"
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="font-medium">
              {tAttention(`kinds.${item.kind}`, { count: item.count })}
            </span>
            {item.samples && item.samples.length > 0 ? (
              <span className="block text-xs break-words text-muted-foreground">
                {item.samples.slice(0, 3).join(" · ")}
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <InsightCard
      title={t("attention.title")}
      description={t("attention.description")}
      isLoading={query.isPending}
      isError={query.isError}
      errorMessage={t("attention.loadError")}
      onRetry={() => void query.refetch()}
    >
      {data && groups ? (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">
                {t("attention.lastOrder")}
              </dt>
              <dd className="mt-0.5 font-medium break-words">
                {date(data.lastOrderAt)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">
                {t("attention.lastPaid")}
              </dt>
              <dd className="mt-0.5 font-medium break-words">
                {date(data.lastPaidAt)}
              </dd>
            </div>
          </dl>
          {groups.branches.length === 0 ? (
            <EmptyState
              description={t("attention.noBranches")}
              className="px-4 py-6"
            />
          ) : (
            <ul className="space-y-3">
              {groups.restaurantItems.length > 0 ? (
                <li className="rounded-2xl border border-warning/40 bg-warning/10 p-3">
                  <p className="text-sm font-semibold">
                    {t("attention.restaurantScope")}
                  </p>
                  {items(groups.restaurantItems)}
                </li>
              ) : null}
              {groups.branches.map((branch) => (
                <li
                  key={branch.branchId}
                  className="rounded-2xl border border-border/70 bg-background/60 p-3"
                >
                  <p className="text-sm font-semibold break-words">{branch.name}</p>
                  {branch.items.length === 0 ? (
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle2
                        className="size-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      {tAttention("allClear")}
                    </p>
                  ) : (
                    items(branch.items)
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </InsightCard>
  );
}
