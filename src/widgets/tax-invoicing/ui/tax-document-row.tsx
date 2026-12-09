"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText, RotateCw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useServerDetailText } from "@/shared/lib/server-detail-text";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/shared/lib/status-tone";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/shared/api/http-client";
import { taxDocumentsApi } from "@/shared/api/tax-documents-api";
import { formatMoney } from "@/shared/lib/format";
import { ConfirmButton } from "@/shared/ui/confirm-button";
import type { TaxDocument } from "@/shared/types/tax-documents";
import { downloadBlob } from "@/widgets/reports/ui/download-blob";
import { formatReportDateTime } from "@/widgets/reports/ui/report-range";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

type TaxDocumentRowProps = {
  doc: TaxDocument;
  token: string | null;
  canRetry: boolean;
  onOpenBill?: (doc: TaxDocument) => void;
};

const KNOWN_ERRORS = [
  "TAX_DOCUMENT_NOT_RETRYABLE",
  "TAX_DOCUMENT_STATE_CHANGED",
  "TAX_DOCUMENT_PDF_NOT_AVAILABLE",
  "TAX_PROVIDER_NOT_ACTIVE",
  "TAX_DOCUMENT_PDF_UNAVAILABLE",
  "TAX_DOCUMENT_NOT_FOUND",
  "TAX_DOCUMENT_NOT_REISSUABLE",
  "TAX_DOCUMENT_REQUIRES_MANUAL_REVIEW",
] as const;

const MANUAL_REVIEW_MARKER = "REQUIRES_MANUAL_REVIEW_DEDUPE_WINDOW";
export function TaxDocumentRow({
  doc,
  token,
  canRetry,
  onOpenBill,
}: TaxDocumentRowProps) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("TaxInvoicing");
  const locale = useLocale();
  const detail = useServerDetailText();
  const queryClient = useQueryClient();
  const [flaggedForReview, setFlaggedForReview] = useState(false);

  const describeError = (error: unknown, fallback: string) => {
    if (!(error instanceof ApiError)) {
      return fallback;
    }

    const raw = JSON.stringify(error.details ?? "");
    const code = KNOWN_ERRORS.find((entry) => raw.includes(entry));

    if (code) {
      return t(`errors.${code}`);
    }

    return error.status === 429 ? t("errors.rateLimited") : fallback;
  };

  const retryMutation = useMutation({
    mutationFn: () => taxDocumentsApi.retry(token!, doc.id),
    onSuccess: () => {
      toast.success(t("retrySuccess"));
      void queryClient.invalidateQueries({ queryKey: ["tax-documents"] });
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        error.code === "TAX_DOCUMENT_REQUIRES_MANUAL_REVIEW"
      ) {
        setFlaggedForReview(true);
        void queryClient.invalidateQueries({ queryKey: ["tax-documents"] });
      }
      toast.error(describeError(error, t("retryError")));
    },
  });

  const reissueMutation = useMutation({
    mutationFn: () => taxDocumentsApi.reissue(token!, doc.id),
    onSuccess: () => {
      toast.success(t("reissueSuccess"));
      void queryClient.invalidateQueries({ queryKey: ["tax-documents"] });
    },
    onError: (error) => {
      toast.error(describeError(error, t("reissueError")));
    },
  });

  const pdfMutation = useMutation({
    mutationFn: async () => {
      const popup = window.open("", "_blank");

      try {
        const blob = await taxDocumentsApi.fetchPdf(token!, doc.id);

        if (popup) {
          const url = URL.createObjectURL(blob);
          popup.location.href = url;
          setTimeout(() => URL.revokeObjectURL(url), 60_000);
        } else {
          downloadBlob(blob, `${doc.type}-${doc.folio ?? doc.id}.pdf`);
        }
      } catch (error) {
        popup?.close();
        throw error;
      }
    },
    onError: (error) => {
      toast.error(describeError(error, t("pdfError")));
    },
  });

  const inManualReview =
    doc.status === "PENDING" &&
    doc.needsManualRetry &&
    doc.lastError === MANUAL_REVIEW_MARKER;
  const canReissue =
    canRetry &&
    doc.type === "BOLETA_AFECTA" &&
    (doc.status === "REJECTED" || inManualReview);
  const showReviewNotice = inManualReview || (flaggedForReview && canReissue);
  const showRetry =
    canRetry && doc.canRetry && !inManualReview && !showReviewNotice;
  const typeLabel = t.has(`types.${doc.type}`) ? t(`types.${doc.type}`) : doc.type;
  const statusLabel =
    doc.status === "PENDING" && doc.needsManualRetry
      ? t("status.NEEDS_RETRY")
      : t(`status.${doc.status}`);

  return (
    <li className="space-y-2 px-4 py-3 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{typeLabel}</p>
            <Badge
              variant={
                doc.needsManualRetry ? "destructive" : statusTone(doc.status)
              }
            >
              {statusLabel}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {[
              doc.folio ? t("folio", { folio: doc.folio }) : null,
              formatReportDateTime(doc.issuedAt ?? doc.createdAt, locale),
              onOpenBill ? null : doc.billLabel,
            ]
              .filter(Boolean)
              .join(" · ")}
            {onOpenBill ? (
              <>
                {" · "}
                <button
                  type="button"
                  className="relative font-medium text-primary underline underline-offset-2 after:absolute after:-inset-x-1 after:-inset-y-3 after:content-[''] hover:text-primary/80 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-ring"
                  aria-label={t("openBillAria", {
                    label: doc.billLabel ?? t("openBill"),
                  })}
                  onClick={() => onOpenBill(doc)}
                >
                  {doc.billLabel ?? t("openBill")}
                </button>
              </>
            ) : null}
          </p>
        </div>
        <p className="shrink-0 font-semibold tabular-nums">
          {formatMoney(doc.totalAmount)}
        </p>
      </div>

      {(doc.lastError || showReviewNotice) && doc.status !== "ISSUED" ? (
        <InlineAlert role="alert" className="rounded-xl px-3 py-2 text-xs break-words">
          {showReviewNotice
            ? t("manualReviewNotice")
            : (detail(doc.lastError) ?? t("lastErrorGeneric"))}
        </InlineAlert>
      ) : null}

      {doc.hasPdf || canReissue || showRetry ? (
        <div className="flex flex-wrap gap-2">
          {doc.hasPdf ? (
            <Button
              size="sm"
              variant="outline"
              className="h-11 pointer-fine:sm:h-10"
              title={viewAsLock.exportTitle}
              disabled={pdfMutation.isPending || viewAsLock.locked}
              onClick={() => pdfMutation.mutate()}
            >
              {pdfMutation.isPending ? <Spinner /> : <FileText />}
              {doc.type === "NOTA_CREDITO" ? t("viewCreditNote") : t("viewReceipt")}
            </Button>
          ) : null}
          {showRetry ? (
            <Button
              size="sm"
              variant="outline"
              className="h-11 pointer-fine:sm:h-10"
              disabled={retryMutation.isPending}
              onClick={() => retryMutation.mutate()}
            >
              {retryMutation.isPending ? <Spinner /> : <RotateCw />}
              {t("retry")}
            </Button>
          ) : null}
          {canReissue ? (
            <ConfirmButton
              size="sm"
              variant="outline"
              className="h-11 rounded-full pointer-fine:sm:h-10"
              confirmLabel={t("reissueConfirm")}
              disabled={reissueMutation.isPending}
              onConfirm={() => reissueMutation.mutate()}
            >
              {reissueMutation.isPending ? <Spinner /> : <RotateCw />}
              {t("reissue")}
            </ConfirmButton>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
