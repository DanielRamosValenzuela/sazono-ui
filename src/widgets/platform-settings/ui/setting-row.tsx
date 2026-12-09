"use client";

import { History, Pencil, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatAppDateTime } from "@/shared/lib/format";
import type { SettingItem, SettingSource } from "@/shared/types/platform-settings";
import { InlineAlert } from "@/shared/ui/inline-alert";
import {
  formatSettingValue,
  localizedText,
  type ValueLabels,
} from "../lib/setting-form";

const SOURCE_TONE = {
  db: "info",
  env: "neutral",
  default: "outline",
} as const;

const SOURCE_LABEL_KEY: Record<SettingSource, string> = {
  db: "sourceDb",
  env: "sourceEnv",
  default: "sourceDefault",
};

type SettingRowProps = {
  item: SettingItem;
  locale: string;
  labels: ValueLabels;
  disabled: boolean;
  readOnly?: boolean;
  onEdit: (item: SettingItem) => void;
  onReset: (item: SettingItem) => void;
  onHistory: (item: SettingItem) => void;
};

export function SettingRow({
  item,
  locale,
  labels,
  disabled,
  readOnly = false,
  onEdit,
  onReset,
  onHistory,
}: SettingRowProps) {
  const t = useTranslations("PlatformSettings");
  const label = localizedText(item, "label", locale);
  const description = localizedText(item, "description", locale);
  const updatedAt = item.updatedAt
    ? formatAppDateTime(item.updatedAt, locale, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

  return (
    <li className="grid gap-3 py-5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium">{label}</h3>
            <Badge variant={SOURCE_TONE[item.source]} data-tour="settings-source">
              {t(SOURCE_LABEL_KEY[item.source])}
            </Badge>
            {item.public ? <Badge variant="warning">{t("publicTag")}</Badge> : null}
          </div>
          {description ? (
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {readOnly ? null : (
            <Button
              variant="outline"
              size="sm"
              data-tour="settings-edit"
              disabled={disabled}
              aria-label={t("editAria", { label })}
              onClick={() => onEdit(item)}
            >
              <Pencil />
              {t("edit")}
            </Button>
          )}
          {!readOnly && item.source === "db" ? (
            <Button
              variant="outline"
              size="sm"
              disabled={disabled}
              aria-label={t("resetAria", { label })}
              onClick={() => onReset(item)}
            >
              <RotateCcw />
              {t("reset")}
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            data-tour="settings-history"
            disabled={disabled}
            aria-label={t("historyAria", { label })}
            onClick={() => onHistory(item)}
          >
            <History />
            {t("history")}
          </Button>
        </div>
      </div>

      <dl className="grid gap-1 text-sm">
        <dt className="text-xs text-muted-foreground">{t("currentValue")}</dt>
        <dd className="font-medium break-all whitespace-pre-wrap">
          {formatSettingValue(item.value, labels)}
        </dd>
      </dl>

      {updatedAt ? (
        <p className="text-xs text-muted-foreground">
          {item.updatedBy
            ? t("changedBy", { name: item.updatedBy.name, date: updatedAt })
            : t("changedAt", { date: updatedAt })}
        </p>
      ) : null}

      {item.invalidInDb ? (
        <InlineAlert tone="warning" className="py-2 text-xs">
          {t(readOnly ? "invalidInDbReadOnly" : "invalidInDb")}
        </InlineAlert>
      ) : null}
    </li>
  );
}
