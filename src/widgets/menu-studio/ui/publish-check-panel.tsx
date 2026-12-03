"use client";

import { AlertCircle, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { ApiError } from "@/shared/api/http-client";
import type { PublishIssue } from "@/shared/types/menu";

type Translate = ReturnType<typeof useTranslations>;

export function describePublishIssue(t: Translate, issue: PublishIssue) {
  const key = `publishIssue_${issue.code}`;

  if (t.has(key)) {
    return t(key, {
      item: issue.itemName ?? "",
      group: issue.groupName ?? "",
      option: issue.optionName ?? "",
    });
  }

  return issue.message ?? issue.code;
}

export function extractPublishIssues(error: unknown): PublishIssue[] {
  if (!(error instanceof ApiError) || typeof error.details !== "object") {
    return [];
  }

  const details = (error.details as { details?: unknown } | null)?.details;

  return Array.isArray(details)
    ? details.filter(
        (entry): entry is PublishIssue =>
          typeof entry === "object" &&
          entry !== null &&
          typeof (entry as PublishIssue).code === "string",
      )
    : [];
}

export function PublishIssueList({
  errors,
  warnings,
}: {
  errors: PublishIssue[];
  warnings: PublishIssue[];
}) {
  const t = useTranslations("MenuStudio");

  return (
    <div className="space-y-3">
      {errors.length ? (
        <div role="alert" className="space-y-1.5">
          <p className="flex items-center gap-2 text-sm font-semibold text-destructive">
            <AlertCircle className="size-4" />
            {t("publishCheckErrorsTitle")}
          </p>
          <ul className="list-disc space-y-1 pl-6 text-sm">
            {errors.map((issue, index) => (
              <li key={`${issue.code}-${index}`}>
                {describePublishIssue(t, issue)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {warnings.length ? (
        <div className="space-y-1.5">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-300">
            <TriangleAlert className="size-4" />
            {t("publishCheckWarningsTitle")}
          </p>
          <ul className="list-disc space-y-1 pl-6 text-sm">
            {warnings.map((issue, index) => (
              <li key={`${issue.code}-${index}`}>
                {describePublishIssue(t, issue)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
