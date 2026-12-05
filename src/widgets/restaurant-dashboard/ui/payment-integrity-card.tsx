"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, CheckCircle2, Copy, RefreshCw, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/shared/api/http-client";
import { paymentIntegrityApi } from "@/shared/api/payment-integrity-api";
import type { PaymentIntegrityFinding } from "@/shared/types/payments";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { SelectInput } from "@/shared/ui/form-controls";
import { formatReportDateTime } from "@/widgets/reports/ui/report-range";
import { Card } from "@/components/ui/card";

type PaymentIntegrityCardProps = {
  token: string | null;
  enabled: boolean;
};

const WINDOW_OPTIONS = [7, 30, 90, 365] as const;
const DEFAULT_WINDOW_DAYS = 30;
const STALE_TIME_MS = 60_000;

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);

    return true;
  } catch {
    const field = document.createElement("textarea");

    field.value = value;
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();

    const ok = document.execCommand("copy");

    field.remove();

    return ok;
  }
}

function CopyIdsButton({ ids }: { ids: string[] }) {
  const t = useTranslations("AdminPayments.integrity");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!(await copyText(ids.join("\n")))) {
      toast.error(t("copyFailed"));

      return;
    }

    setCopied(true);
    toast.success(t("copied"));
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button type="button" variant="outline" className="h-11" onClick={copy}>
      {copied ? <Check /> : <Copy />}
      {t("copyIds")}
    </Button>
  );
}

function FindingItem({ finding }: { finding: PaymentIntegrityFinding }) {
  const t = useTranslations("AdminPayments.integrity");
  const known = t.has(`codes.${finding.code}.title`);

  return (
    <li className="space-y-3 rounded-2xl border border-destructive/25 bg-destructive/5 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 font-medium">
          {known ? t(`codes.${finding.code}.title`) : finding.code}
        </p>
        <Badge variant="destructive">
          {t("count", { count: finding.count })}
        </Badge>
      </div>
      {known ? (
        <>
          <p className="text-sm text-muted-foreground">
            {t(`codes.${finding.code}.meaning`)}
          </p>
          <p className="text-sm">
            <span className="font-medium">{t("whatToDo")}</span>{" "}
            {t(`codes.${finding.code}.action`)}
          </p>
        </>
      ) : null}
      {finding.sampleIds.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            {finding.count > finding.sampleIds.length
              ? t("samplesPartial", {
                  shown: finding.sampleIds.length,
                  count: finding.count,
                })
              : t("samples")}
          </p>
          <ul className="flex flex-wrap gap-2">
            {finding.sampleIds.map((id) => (
              <li
                key={id}
                className="rounded-lg border border-border/70 bg-background px-2 py-1 font-mono text-xs break-all"
              >
                {id}
              </li>
            ))}
          </ul>
          <CopyIdsButton ids={finding.sampleIds} />
        </div>
      ) : null}
    </li>
  );
}

export function PaymentIntegrityCard({ token, enabled }: PaymentIntegrityCardProps) {
  const t = useTranslations("AdminPayments.integrity");
  const locale = useLocale();
  const [days, setDays] = useState<number>(DEFAULT_WINDOW_DAYS);
  const query = useQuery({
    queryKey: ["payments", "integrity", days],
    enabled: enabled && Boolean(token),
    staleTime: STALE_TIME_MS,
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: () => paymentIntegrityApi.get(token!, days),
  });
  const report = query.data;
  const active = report?.findings.filter((finding) => finding.count > 0) ?? [];
  const error = query.error;
  const rateLimited = error instanceof ApiError && error.status === 429;

  return (
    <Card variant="plain" as="section" className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-xl font-bold">{t("title")}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <div className="flex w-full items-end gap-2 sm:w-auto">
          <div className="w-full sm:w-44">
            <label htmlFor="payment-integrity-days" className="sr-only">
              {t("windowLabel")}
            </label>
            <SelectInput
              id="payment-integrity-days"
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
            >
              {WINDOW_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {t("windowOption", { days: option })}
                </option>
              ))}
            </SelectInput>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-11 shrink-0"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {query.isFetching ? <Spinner /> : <RefreshCw />}
            {t("refresh")}
          </Button>
        </div>
      </div>

      {query.isLoading ? (
        <Skeleton className="h-24 w-full rounded-2xl" />
      ) : error ? (
        <InlineAlert className="rounded-2xl px-4 py-3 text-sm">
          {rateLimited ? t("rateLimited") : t("error")}
        </InlineAlert>
      ) : report ? (
        <div className="space-y-3">
          {report.ok || active.length === 0 ? (
            <InlineAlert
              tone="success"
              className="flex items-start gap-3 rounded-2xl px-4 py-3 text-sm"
            >
              <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden />
              <div>
                <p className="font-medium">{t("okTitle")}</p>
                <p className="mt-0.5">{t("okDescription", { days: report.windowDays })}</p>
              </div>
            </InlineAlert>
          ) : (
            <>
              <InlineAlert
                tone="warning"
                className="flex items-start gap-3 rounded-2xl px-4 py-3 text-sm"
              >
                <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
                <p className="font-medium">
                  {t("findingsSummary", {
                    count: active.length,
                    days: report.windowDays,
                  })}
                </p>
              </InlineAlert>
              <ul className="space-y-3">
                {active.map((finding) => (
                  <FindingItem key={finding.code} finding={finding} />
                ))}
              </ul>
            </>
          )}
          <p className="text-xs text-muted-foreground">
            {t("checkedAt", {
              date: formatReportDateTime(report.checkedAt, locale),
            })}
          </p>
        </div>
      ) : (
        <p className="py-4 text-center text-sm text-muted-foreground">
          {t("empty")}
        </p>
      )}
    </Card>
  );
}
