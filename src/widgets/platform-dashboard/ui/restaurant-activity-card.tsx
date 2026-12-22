"use client";

import { History } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { adminApi } from "@/shared/api/admin-api";
import { formatAppDateTime } from "@/shared/lib/format";
import { isRedactedValue } from "@/shared/lib/redacted-value";
import { EmptyState } from "@/shared/ui/empty-state";
import { InsightCard } from "./insight-card";

const DATE_TIME = { dateStyle: "medium", timeStyle: "short" } as const;

export const activityKey = (restaurantId: string) =>
  ["admin", "restaurants", "activity", restaurantId] as const;

type RestaurantActivityCardProps = {
  accessToken: string;
  restaurantId: string;
};

export function RestaurantActivityCard({
  accessToken,
  restaurantId,
}: RestaurantActivityCardProps) {
  const t = useTranslations("RestaurantDetail");
  const tDirectory = useTranslations("RestaurantsDirectory");
  const locale = useLocale();
  const query = useQuery({
    queryKey: activityKey(restaurantId),
    queryFn: () => adminApi.getRestaurantActivity(accessToken, restaurantId),
  });
  const items = query.data?.items ?? [];
  const value = (field: string, raw: string | number | null) => {
    if (raw === null || raw === "") {
      return t("activity.emptyValue");
    }

    if (isRedactedValue(String(raw))) {
      return t("activity.hiddenValue");
    }

    if (field === "status") {
      return raw === "ACTIVE" ? tDirectory("statusActive") : tDirectory("statusInactive");
    }

    if (field === "platformFeeFrom") {
      return formatAppDateTime(`${raw}-01T12:00:00Z`, locale, {
        month: "long",
        year: "numeric",
      });
    }

    return String(raw);
  };

  return (
    <InsightCard
      title={t("activity.title")}
      description={t("activity.description")}
      isLoading={query.isPending}
      isError={query.isError}
      errorMessage={t("activity.loadError")}
      onRetry={() => void query.refetch()}
    >
      {items.length === 0 ? (
        <EmptyState
          icon={<History />}
          description={t("activity.empty")}
          className="px-4 py-6"
        />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const changes = item.changes.filter((change) =>
              t.has(`activity.fields.${change.field}`),
            );

            return (
              <li
                key={item.id}
                className="rounded-2xl border border-border/70 bg-background/60 p-3 text-sm"
              >
                <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium">
                    {item.operatorFirstName ?? t("activity.operatorUnknown")}
                  </span>
                  <time
                    dateTime={item.createdAt}
                    className="text-xs text-muted-foreground"
                  >
                    {formatAppDateTime(item.createdAt, locale, DATE_TIME)}
                  </time>
                </p>
                {changes.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {t("activity.noChanges")}
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1 text-xs break-words text-muted-foreground">
                    {changes.map((change) => (
                      <li key={change.field}>
                        {t("activity.change", {
                          field: t(`activity.fields.${change.field}`),
                          before: value(change.field, change.before),
                          after: value(change.field, change.after),
                        })}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </InsightCard>
  );
}
