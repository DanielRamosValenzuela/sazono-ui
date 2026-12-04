"use client";

import { useEffect, useRef } from "react";
import { CheckCircle2, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { InlineAlert } from "@/shared/ui/inline-alert";
import type {
  ImportIssue,
  ImportReport,
  ImportStationResolutionKind,
} from "@/shared/types/menu-transfer";

const STATION_BADGE_VARIANT: Record<
  ImportStationResolutionKind,
  "success" | "info" | "warning" | "destructive"
> = {
  MATCHED: "success",
  CREATE: "info",
  FALLBACK: "warning",
  MISSING: "destructive",
};

type Translator = ReturnType<typeof useTranslations>;

function issueText(issue: ImportIssue, t: Translator, locale: string) {
  const key = `transferIssue_${issue.code}`;

  if (t.has(key)) {
    try {
      return t(key, issue.params ?? {});
    } catch {
      return t("transferIssue_UNKNOWN");
    }
  }

  if (locale === "es" && issue.message.trim()) {
    return issue.message;
  }

  return t("transferIssue_UNKNOWN");
}

function IssueList({
  issues,
  t,
  locale,
}: {
  issues: ImportIssue[];
  t: Translator;
  locale: string;
}) {
  return (
    <ul className="mt-2 grid list-disc gap-1.5 pl-5">
      {issues.map((issue, index) => {
        const location = [
          issue.row !== undefined
            ? t("transferIssueRow", { row: issue.row })
            : null,
          issue.column
            ? t("transferIssueColumn", { column: issue.column })
            : null,
          issue.row === undefined && issue.path ? issue.path : null,
        ].filter(Boolean);

        return (
          <li key={`${issue.code}-${index}`} className="[overflow-wrap:anywhere]">
            {location.length ? (
              <span className="font-semibold">{location.join(" · ")}: </span>
            ) : null}
            {issueText(issue, t, locale)}
          </li>
        );
      })}
    </ul>
  );
}

export function MenuTransferReport({
  report,
  className,
}: {
  report: ImportReport;
  className?: string;
}) {
  const t = useTranslations("MenuStudio");
  const locale = useLocale();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { summary } = report;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const summaryParts = [
    t("transferSummaryCategories", { count: summary.categories }),
    t("transferSummaryItems", { count: summary.items }),
    t("transferSummaryGroups", {
      created: summary.modifierGroupsCreated,
      reused: summary.modifierGroupsReused,
    }),
    t("transferSummaryImages", {
      kept: summary.imagesKept,
      dropped: summary.imagesDropped,
    }),
  ];

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("grid gap-3 rounded-2xl border border-border/70 p-4", className)}
    >
      <h3
        ref={headingRef}
        tabIndex={-1}
        className="flex items-start gap-2 text-sm font-semibold outline-none"
      >
        {report.valid ? (
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
        ) : (
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
        )}
        <span>
          {report.valid
            ? t("transferReportValid")
            : t("transferReportInvalid", { count: report.totalErrors })}
        </span>
      </h3>

      <p className="text-sm text-muted-foreground">{summaryParts.join(" · ")}</p>

      {summary.stations.length ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {t("transferStationsTitle")}
          </p>
          <ul className="grid gap-1.5">
            {summary.stations.map((station) => (
              <li
                key={station.name}
                className="flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <span className="min-w-0 [overflow-wrap:anywhere] font-medium">
                  {station.name}
                </span>
                <Badge variant={STATION_BADGE_VARIANT[station.resolution]}>
                  {t(`transferStation${station.resolution}`)}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {report.errors.length ? (
        <InlineAlert tone="danger" role="group" aria-label={t("transferErrorsTitle")}>
          <p className="font-semibold">{t("transferErrorsTitle")}</p>
          <IssueList issues={report.errors} t={t} locale={locale} />
          {report.totalErrors > report.errors.length ? (
            <p className="mt-2 text-xs">
              {t("transferReportTruncated", {
                shown: report.errors.length,
                total: report.totalErrors,
              })}
            </p>
          ) : null}
        </InlineAlert>
      ) : null}

      {report.warnings.length ? (
        <InlineAlert tone="warning" role="group" aria-label={t("transferWarningsTitle")}>
          <p className="font-semibold">{t("transferWarningsTitle")}</p>
          <IssueList issues={report.warnings} t={t} locale={locale} />
          {report.totalWarnings > report.warnings.length ? (
            <p className="mt-2 text-xs">
              {t("transferReportTruncated", {
                shown: report.warnings.length,
                total: report.totalWarnings,
              })}
            </p>
          ) : null}
        </InlineAlert>
      ) : null}
    </div>
  );
}
