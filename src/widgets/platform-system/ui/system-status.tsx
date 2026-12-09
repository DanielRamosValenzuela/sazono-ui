"use client";

import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { platformSettingsApi } from "@/shared/api/platform-settings-api";
import { formatAppDateTime } from "@/shared/lib/format";
import type { SystemCheck } from "@/shared/types/platform-settings";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { cn } from "@/lib/utils";
import {
  groupChecks,
  normalizeLevel,
  summarizeChecks,
  visibleDetails,
  type DetailEntry,
} from "../lib/system-status";

const DOT_CLASS = {
  ok: "bg-success",
  warning: "bg-warning",
  off: "bg-muted-foreground/40",
} as const;

export function SystemStatus() {
  const t = useTranslations("PlatformSystem");
  const locale = useLocale();
  const session = useAdminSession();

  const statusQuery = useQuery({
    queryKey: ["admin", "system-status"],
    enabled: session.isClientReady && Boolean(session.accessToken),
    retry: false,
    queryFn: () => platformSettingsApi.systemStatus(session.accessToken!),
  });

  const data = statusQuery.data;
  const checks = data?.checks ?? [];
  const summary = summarizeChecks(checks);
  const groups = groupChecks(checks);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-heading text-3xl font-bold tracking-tight">
              {t("pageTitle")}
            </h1>
            <LazyInfoTip label={t("levelsTipLabel")} side="bottom">
              <p>
                {t("levelsTipText", {
                  ok: t("levels.ok"),
                  warning: t("levels.warning"),
                  off: t("levels.off"),
                })}
              </p>
            </LazyInfoTip>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {t("pageDescription")}
          </p>
          {data ? (
            <p className="mt-2 text-xs text-muted-foreground">
              {t("generatedAt", {
                date: formatAppDateTime(data.generatedAt, locale, {
                  dateStyle: "medium",
                  timeStyle: "medium",
                }),
                env: data.nodeEnv,
              })}
            </p>
          ) : null}
        </div>
        <Button
          variant="outline"
          size="lg"
          disabled={statusQuery.isFetching}
          onClick={() => statusQuery.refetch()}
        >
          {statusQuery.isFetching ? <Spinner /> : <RefreshCw />}
          {t("refresh")}
        </Button>
      </header>

      {data ? (
        <InlineAlert
          tone={summary.warning > 0 ? "warning" : summary.off > 0 ? "info" : "success"}
          className="space-y-1"
        >
          <p className="font-medium">
            {summary.warning > 0
              ? t("bannerWarnings", { count: summary.warning })
              : t("bannerOk")}
          </p>
          {summary.off > 0 ? (
            <p>{t("bannerOff", { count: summary.off })}</p>
          ) : null}
        </InlineAlert>
      ) : null}

      {statusQuery.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      ) : statusQuery.isError && !data ? (
        <Card
          role="alert"
          variant="plain"
          className="flex flex-col items-center gap-3 px-6 py-14 text-center"
        >
          <p className="font-medium">{t("loadError")}</p>
          <Button variant="outline" onClick={() => statusQuery.refetch()}>
            {t("retry")}
          </Button>
        </Card>
      ) : groups.length === 0 ? (
        <EmptyState description={t("empty")} className="px-4 py-10" />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {groups.map(({ group, checks: groupItems }) => (
            <Card
              key={group}
              as="section"
              variant="plain"
              aria-labelledby={`system-group-${group}`}
              className="p-5 sm:p-6"
            >
              <h2
                id={`system-group-${group}`}
                className="mb-2 text-lg font-semibold"
              >
                {t.has(`groups.${group}`) ? t(`groups.${group}`) : group}
              </h2>
              <ul className="divide-y divide-border/60">
                {groupItems.map((check) => (
                  <CheckRow key={check.id} check={check} />
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function CheckRow({ check }: { check: SystemCheck }) {
  const t = useTranslations("PlatformSystem");
  const level = normalizeLevel(check.level);
  const title = t.has(`checks.${check.id}.title`)
    ? t(`checks.${check.id}.title`)
    : check.id;
  const hint = t.has(`checks.${check.id}.hint`)
    ? t(`checks.${check.id}.hint`)
    : t("unknownHint");
  const details = visibleDetails(check);

  return (
    <li className="flex items-start gap-3 py-3">
      <span
        aria-hidden="true"
        className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", DOT_CLASS[level])}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <p className="font-medium">{title}</p>
          <span className="text-xs text-muted-foreground">{t(`levels.${level}`)}</span>
        </div>
        {details.length > 0 ? (
          <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
            {details.map((entry) => (
              <div key={entry.key} className="flex gap-1">
                <dt>{t(`details.${entry.key}`)}:</dt>
                <dd className="font-medium text-foreground">
                  <DetailValue entry={entry} />
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {level !== "ok" ? (
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{hint}</p>
        ) : null}
      </div>
    </li>
  );
}

function DetailValue({ entry }: { entry: DetailEntry }) {
  const t = useTranslations("PlatformSystem");

  if (entry.key === "source") {
    const source = String(entry.value);

    return <>{t.has(`sources.${source}`) ? t(`sources.${source}`) : t("sources.unknown")}</>;
  }

  if (typeof entry.value === "boolean") {
    return <>{t(entry.value ? "yes" : "no")}</>;
  }

  return <>{entry.value}</>;
}
