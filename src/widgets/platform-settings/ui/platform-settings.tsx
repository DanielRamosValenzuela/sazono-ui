"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { platformSettingsApi } from "@/shared/api/platform-settings-api";
import type { SettingItem } from "@/shared/types/platform-settings";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import {
  SETTINGS_QUERY_KEY,
  groupSettings,
  type ValueLabels,
} from "../lib/setting-form";
import { SettingEditDialog, type EditMode } from "./setting-edit-dialog";
import { SettingHistoryDialog } from "./setting-history-dialog";
import { SettingRow } from "./setting-row";

type EditTarget = { key: string; mode: EditMode };

export function PlatformSettings() {
  const t = useTranslations("PlatformSettings");
  const locale = useLocale();
  const session = useAdminSession();
  const readOnly = session.isPlatformSupport;
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [historyKey, setHistoryKey] = useState<string | null>(null);

  const settingsQuery = useQuery({
    queryKey: SETTINGS_QUERY_KEY,
    enabled: session.isClientReady && Boolean(session.accessToken),
    retry: false,
    queryFn: () => platformSettingsApi.list(session.accessToken!),
  });

  const data = settingsQuery.data;
  const items = data?.items ?? [];
  const tableMissing = data?.tableMissing ?? false;
  const groups = groupSettings(items);
  const labels: ValueLabels = {
    empty: t("valueEmpty"),
    on: t("valueOn"),
    off: t("valueOff"),
  };
  const editItem = editTarget
    ? items.find((item) => item.key === editTarget.key)
    : undefined;
  const historyItem = historyKey
    ? items.find((item) => item.key === historyKey)
    : undefined;

  const startEdit = (mode: EditMode) => (item: SettingItem) =>
    setEditTarget({ key: item.key, mode });

  return (
    <div className="space-y-6">
      <header data-tour="settings-intro">
        <div className="flex items-center gap-2">
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            {t("pageTitle")}
          </h1>
          <LazyInfoTip label={t("sourceTipLabel")} side="bottom">
            <p>
              {t(readOnly ? "sourceTipTextReadOnly" : "sourceTipText", {
                db: t("sourceDb"),
                env: t("sourceEnv"),
                fallback: t("sourceDefault"),
                reset: t("reset"),
              })}
            </p>
          </LazyInfoTip>
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t(readOnly ? "introReadOnly" : "intro")}
        </p>
      </header>

      {tableMissing ? (
        <InlineAlert tone="warning">{t("tableMissing")}</InlineAlert>
      ) : null}

      {settingsQuery.isLoading ? (
        <div className="grid gap-4">
          <Skeleton className="h-56 w-full rounded-3xl" />
          <Skeleton className="h-56 w-full rounded-3xl" />
        </div>
      ) : settingsQuery.isError && !data ? (
        <Card
          role="alert"
          variant="plain"
          className="flex flex-col items-center gap-3 px-6 py-14 text-center"
        >
          <p className="font-medium">{t("loadError")}</p>
          <Button variant="outline" onClick={() => settingsQuery.refetch()}>
            {t("retry")}
          </Button>
        </Card>
      ) : groups.length === 0 ? (
        <EmptyState description={t("empty")} className="px-4 py-10" />
      ) : (
        groups.map(({ group, items: groupItems }) => (
          <Card
            key={group}
            as="section"
            variant="plain"
            aria-labelledby={`settings-group-${group}`}
            className="p-5 sm:p-6"
          >
            <h2
              id={`settings-group-${group}`}
              className="mb-5 text-lg font-semibold"
            >
              {t.has(`groups.${group}`) ? t(`groups.${group}`) : group}
            </h2>
            <ul className="divide-y divide-border/60">
              {groupItems.map((item) => (
                <SettingRow
                  key={item.key}
                  item={item}
                  locale={locale}
                  labels={labels}
                  disabled={tableMissing}
                  readOnly={readOnly}
                  onEdit={startEdit("edit")}
                  onReset={startEdit("reset")}
                  onHistory={(entry) => setHistoryKey(entry.key)}
                />
              ))}
            </ul>
          </Card>
        ))
      )}

      {!readOnly && editTarget && editItem ? (
        <SettingEditDialog
          key={`${editItem.key}:${editTarget.mode}`}
          item={editItem}
          mode={editTarget.mode}
          locale={locale}
          labels={labels}
          onClose={() => setEditTarget(null)}
        />
      ) : null}

      {historyItem ? (
        <SettingHistoryDialog
          item={historyItem}
          locale={locale}
          labels={labels}
          onClose={() => setHistoryKey(null)}
        />
      ) : null}
    </div>
  );
}
