"use client";

import { useQuery } from "@tanstack/react-query";
import { CircleAlert, Download, Printer, ReceiptText } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/http-client";
import { qrApi } from "@/shared/api/qr-api";
import { formatMoney } from "@/shared/lib/format";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { formatReportDateTime } from "@/widgets/reports/ui/report-range";

type QrReceiptViewProps = {
  qrToken?: string;
  billId?: string;
};

function isPresent<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function Message({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <CircleAlert className="size-7" />
      </div>
      <h1 className="font-heading text-2xl font-bold">{title}</h1>
      <p className="text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}

export function QrReceiptView({ qrToken, billId }: QrReceiptViewProps) {
  const t = useTranslations("QrReceipt");
  const locale = useLocale();
  const query = useQuery({
    queryKey: ["qr-receipt", qrToken, billId],
    queryFn: () => qrApi.getReceipt(qrToken as string, billId as string),
    enabled: Boolean(qrToken) && Boolean(billId),
    retry: false,
    refetchInterval: (state) =>
      state.state.data?.documents?.some((doc) => doc.status === "PENDING")
        ? 8_000
        : false,
  });
  const receipt = query.data;
  const backHref = qrToken ? `/qr?table=${encodeURIComponent(qrToken)}` : "/qr";

  return (
    <main id="main-content" tabIndex={-1} className="min-h-dvh text-foreground">
      <div className="mx-auto w-full max-w-md px-5 pb-12 pt-5">
        <div className="flex items-center justify-between gap-3 print:hidden">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>

        {!qrToken || !billId ? (
          <Message
            title={t("missingTitle")}
            description={t("missingDescription")}
          />
        ) : query.isPending ? (
          <div className="mt-8 space-y-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-40 w-full rounded-3xl" />
          </div>
        ) : query.isError || !receipt ? (
          <Message
            title={t("errorTitle")}
            description={
              query.error instanceof ApiError && query.error.status === 404
                ? t("notFoundDescription")
                : t("errorDescription")
            }
          />
        ) : (
          <article className="mt-8 space-y-5">
            <header className="space-y-1">
              <div className="flex items-center gap-2 text-primary">
                <ReceiptText className="size-5" />
                <p className="text-xs font-semibold uppercase tracking-[0.2em]">
                  {t("eyebrow")}
                </p>
              </div>
              <h1 className="font-heading text-3xl font-bold leading-tight">
                {receipt.restaurantName ?? t("title")}
              </h1>
              {receipt.restaurantTaxId ? (
                <p className="text-sm text-muted-foreground">
                  {t("taxId", {
                    label: receipt.restaurantTaxIdLabel ?? "RUT",
                    taxId: receipt.restaurantTaxId,
                  })}
                </p>
              ) : null}
              {receipt.branchName ? (
                <p className="text-sm text-muted-foreground">
                  {receipt.branchName}
                </p>
              ) : null}
              <p className="text-sm text-muted-foreground">
                {[
                  isPresent(receipt.billNumber)
                    ? t("billNumber", { number: receipt.billNumber })
                    : null,
                  receipt.paidAt
                    ? formatReportDateTime(receipt.paidAt, locale)
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </header>

            {receipt.lines && receipt.lines.length > 0 ? (
              <ul className="space-y-1 border-y border-dashed border-border/70 py-3 text-sm">
                {receipt.lines.map((line, index) => (
                  <li
                    key={`${line.name}-${index}`}
                    className="flex items-baseline justify-between gap-3"
                  >
                    <span className="min-w-0 text-muted-foreground">
                      <span className="font-semibold tabular-nums text-foreground">
                        {line.quantity}×
                      </span>{" "}
                      {line.name}
                    </span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {formatMoney(line.totalPrice, "CLP")}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}

            <dl className="space-y-2 text-sm">
              {isPresent(receipt.subtotalAmount) ? (
                <div className="flex items-baseline justify-between">
                  <dt className="text-muted-foreground">{t("subtotal")}</dt>
                  <dd className="font-medium tabular-nums">
                    {formatMoney(receipt.subtotalAmount, "CLP")}
                  </dd>
                </div>
              ) : null}
              {isPresent(receipt.tipAmount) && Number(receipt.tipAmount) > 0 ? (
                <div className="flex items-baseline justify-between">
                  <dt className="text-muted-foreground">{t("tip")}</dt>
                  <dd className="font-medium tabular-nums">
                    {formatMoney(receipt.tipAmount, "CLP")}
                  </dd>
                </div>
              ) : null}
              {isPresent(receipt.totalAmount) ? (
                <div className="flex items-baseline justify-between border-t border-border/60 pt-3">
                  <dt className="text-base font-medium">{t("total")}</dt>
                  <dd className="font-heading text-2xl font-bold tabular-nums">
                    {formatMoney(receipt.totalAmount, "CLP")}
                  </dd>
                </div>
              ) : null}
            </dl>

            {receipt.payments && receipt.payments.length > 0 ? (
              <section className="space-y-1 text-sm">
                <h2 className="font-semibold">{t("payments")}</h2>
                <ul className="space-y-1 text-muted-foreground">
                  {receipt.payments.map((payment, index) => (
                    <li
                      key={`${payment.method ?? "p"}-${index}`}
                      className="flex items-baseline justify-between gap-3"
                    >
                      <span>
                        {payment.method && t.has(`method.${payment.method}`)
                          ? t(`method.${payment.method}`)
                          : t("methodOther")}
                      </span>
                      <span className="tabular-nums">
                        {formatMoney(payment.amount, "CLP")}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="space-y-2 print:hidden">
              <h2 className="text-sm font-semibold">{t("taxDocuments")}</h2>
              {receipt.documents && receipt.documents.length > 0 ? (
                <ul className="space-y-2">
                  {receipt.documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/70 bg-card px-4 py-3 text-sm"
                    >
                      <span className="min-w-0">
                        {t.has(`docType.${doc.type}`)
                          ? t(`docType.${doc.type}`)
                          : doc.type}
                        {isPresent(doc.folio)
                          ? ` · ${t("folio", { folio: doc.folio })}`
                          : ""}
                      </span>
                      {doc.status === "ISSUED" && doc.hasPdf !== false ? (
                        <a
                          href={qrApi.receiptPdfUrl(qrToken, billId, doc.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
                        >
                          <Download className="size-4" />
                          {t("downloadPdf")}
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {doc.status === "REJECTED"
                            ? t("docRejected")
                            : t("docPending")}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("noTaxDocument")}
                </p>
              )}
            </section>

            <div className="flex flex-col gap-2 print:hidden">
              <Button
                type="button"
                size="lg"
                className="h-11 w-full rounded-full"
                onClick={() => window.print()}
              >
                <Printer />
                {t("print")}
              </Button>
              <Link
                href={backHref}
                className="inline-flex h-11 items-center justify-center rounded-full text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("back")}
              </Link>
            </div>
          </article>
        )}
      </div>
    </main>
  );
}
