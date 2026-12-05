"use client";

import { BellOff } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatAppDateTime } from "@/shared/lib/format";
import { useRoleLabel } from "@/shared/lib/role-label";
import type { StaffAlert } from "@/shared/types/staff-alerts";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { cn } from "@/lib/utils";

type AlertListProps = {
  alerts: StaffAlert[];
  isLoading: boolean;
  isError: boolean;
  seenMs: number | null;
  onRetry: () => void;
};

export function AlertList({
  alerts,
  isLoading,
  isError,
  seenMs,
  onRetry,
}: AlertListProps) {
  const t = useTranslations("StaffAlerts");
  const locale = useLocale();
  const roleLabel = useRoleLabel();

  return (
    <section className="space-y-3" aria-labelledby="staff-alerts-list-title">
      <h3
        id="staff-alerts-list-title"
        className="font-heading text-base font-bold"
      >
        {t("listTitle")}
      </h3>
      {isError ? (
        <InlineAlert className="flex flex-wrap items-center justify-between gap-2">
          <span>{t("loadError")}</span>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={onRetry}
          >
            {t("retry")}
          </Button>
        </InlineAlert>
      ) : null}
      {isLoading && alerts.length === 0 ? (
        <div className="space-y-2">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      ) : null}
      {!isLoading && !isError && alerts.length === 0 ? (
        <EmptyState
          icon={<BellOff aria-hidden="true" />}
          title={t("emptyTitle")}
          description={t("emptyDescription")}
        />
      ) : null}
      <ul aria-live="polite" className="space-y-2">
        {alerts.map((alert) => {
          const unread =
            !alert.mine &&
            seenMs !== null &&
            Date.parse(alert.createdAt) > seenMs;

          return (
            <li
              key={alert.alertId}
              className={cn(
                "space-y-1 rounded-2xl border bg-background/60 px-4 py-3",
                unread ? "border-primary" : "border-border/70"
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="min-w-0 break-words font-medium text-foreground">
                  {t("fromLine", {
                    name: alert.sender.name,
                    role: roleLabel.label(alert.sender.role),
                  })}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {unread ? (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[0.6875rem] font-semibold text-primary-foreground">
                      {t("newBadge")}
                    </span>
                  ) : null}
                  <time dateTime={alert.createdAt} className="tabular-nums">
                    {formatAppDateTime(alert.createdAt, locale, {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    })}
                  </time>
                </span>
              </div>
              <p className="text-sm leading-6 break-words">{alert.message}</p>
              <p className="text-xs text-muted-foreground">
                {t("toLine", { roles: roleLabel.labels(alert.targetRoles) })}
                {alert.mine ? ` · ${t("mine")}` : ""}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
