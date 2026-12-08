"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { platformSettingsApi } from "@/shared/api/platform-settings-api";
import { formatAppDateTime } from "@/shared/lib/format";
import type { SettingItem } from "@/shared/types/platform-settings";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import {
  SETTINGS_HISTORY_KEY,
  formatSettingValue,
  localizedText,
  type ValueLabels,
} from "../lib/setting-form";

type SettingHistoryDialogProps = {
  item: SettingItem;
  locale: string;
  labels: ValueLabels;
  onClose: () => void;
};

export function SettingHistoryDialog({
  item,
  locale,
  labels,
  onClose,
}: SettingHistoryDialogProps) {
  const t = useTranslations("PlatformSettings");
  const session = useAdminSession();
  const historyQuery = useQuery({
    queryKey: [...SETTINGS_HISTORY_KEY, item.key],
    enabled: session.isClientReady && Boolean(session.accessToken),
    retry: false,
    queryFn: () => platformSettingsApi.history(session.accessToken!, item.key),
  });
  const entries = historyQuery.data?.items ?? [];

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-2xl p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>
            {t("historyTitle", { label: localizedText(item, "label", locale) })}
          </DialogTitle>
          <DialogDescription>{t("historyDescription")}</DialogDescription>
        </DialogHeader>

        {historyQuery.isLoading ? (
          <div className="grid gap-3">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
        ) : historyQuery.isError ? (
          <InlineAlert className="flex flex-wrap items-center justify-between gap-3">
            <span>{t("historyError")}</span>
            <Button variant="outline" size="sm" onClick={() => historyQuery.refetch()}>
              {t("retry")}
            </Button>
          </InlineAlert>
        ) : entries.length === 0 ? (
          <EmptyState description={t("historyEmpty")} className="px-4 py-8" />
        ) : (
          <ol className="grid gap-3">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="rounded-2xl border border-border/70 bg-background/60 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={entry.action === "RESET" ? "neutral" : "info"}>
                      {t(entry.action === "RESET" ? "historyReset" : "historyUpdated")}
                    </Badge>
                    <span className="font-medium">
                      {entry.actorName ?? t("historySystem")}
                    </span>
                  </div>
                  <time
                    dateTime={entry.createdAt}
                    className="text-xs text-muted-foreground"
                  >
                    {formatAppDateTime(entry.createdAt, locale, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </time>
                </div>
                <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 break-all">
                  <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                    {formatSettingValue(entry.before, labels)}
                  </code>
                  <span aria-label={t("historyArrow")}>&rarr;</span>
                  <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                    {formatSettingValue(entry.after, labels)}
                  </code>
                </p>
                {entry.reason ? (
                  <p className="mt-2 text-xs break-words whitespace-pre-wrap text-muted-foreground">
                    {t("historyReason", { reason: entry.reason })}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}
