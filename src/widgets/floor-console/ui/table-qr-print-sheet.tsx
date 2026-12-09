"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Printer, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isRedactedValue } from "@/shared/lib/redacted-value";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";
import type { FloorTable } from "@/shared/types/floor";
import {
  buildTableQrUrl,
  getQrBaseUrl,
  isQrBaseUrlUncertain,
  renderTableQr,
} from "@/shared/lib/table-qr";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { EmptyState } from "@/shared/ui/empty-state";

const PRINT_STYLE =
  "@media print{body>*:not([data-qr-print-root]){display:none!important}" +
  "[data-qr-print-root]{position:static!important;overflow:visible!important;" +
  "height:auto!important;background:#fff!important;color:#000!important}" +
  "@page{size:A4;margin:8mm}}";

type TableQrPrintSheetProps = {
  tables: FloorTable[];
  branchName: string;
  onClose: () => void;
};

export function TableQrPrintSheet({
  tables,
  branchName,
  onClose,
}: TableQrPrintSheetProps) {
  const t = useTranslations("FloorConsole");
  const viewAsLock = useViewAsLock();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <div
      data-qr-print-root
      role="dialog"
      aria-modal="true"
      aria-labelledby="table-qr-print-title"
      className="fixed inset-0 z-[60] overflow-y-auto bg-background"
    >
      <style>{PRINT_STYLE}</style>
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-5 print:max-w-none print:space-y-0 print:p-0">
        <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
          <div className="min-w-0">
            <h2
              id="table-qr-print-title"
              className="font-heading text-2xl font-semibold"
            >
              {t("qrPrintTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("qrPrintDescription")}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              className="min-h-11 rounded-full"
              disabled={tables.length === 0 || viewAsLock.locked}
              title={viewAsLock.title}
              onClick={() => window.print()}
            >
              <Printer className="size-4" />
              {t("qrPrint")}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 rounded-full"
              autoFocus
              onClick={onClose}
            >
              <X className="size-4" />
              {t("qrPrintClose")}
            </Button>
          </div>
        </div>

        {isQrBaseUrlUncertain() ? (
          <InlineAlert
            role="alert"
            tone="warning"
            className="flex items-start gap-3 rounded-2xl p-3 text-sm print:hidden text-foreground"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" />
            <p>{t("qrOriginWarning", { origin: getQrBaseUrl() })}</p>
          </InlineAlert>
        ) : null}

        {tables.length === 0 ? (
          <EmptyState
            description={t("qrPrintEmpty")}
            className="print:hidden"
          />
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2 print:gap-3">
          {tables.map((table) => (
            <QrPrintCard key={table.tableId} table={table} branchName={branchName} />
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function QrPrintCard({
  table,
  branchName,
}: {
  table: FloorTable;
  branchName: string;
}) {
  const t = useTranslations("FloorConsole");
  const viewAsLock = useViewAsLock();
  const hidden = viewAsLock.locked || isRedactedValue(table.qrToken);
  const url = hidden ? "" : buildTableQrUrl(table.qrToken);
  const { data: dataUrl } = useQuery({
    queryKey: ["floor", "qr-print", url],
    enabled: Boolean(url),
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: () => renderTableQr(url, 600),
  });

  return (
    <figure className="flex flex-col items-center gap-2 break-inside-avoid rounded-2xl border border-border bg-white p-4 text-center text-black print:h-[8.8cm] print:justify-between print:rounded-none print:border-black/40 print:p-3">
      <figcaption className="min-w-0">
        <p className="truncate text-xs font-medium tracking-[0.18em] uppercase opacity-70">
          {branchName}
        </p>
        <p className="truncate text-lg leading-tight font-semibold">
          {table.name}
        </p>
        <p className="text-xs opacity-70">{table.code}</p>
      </figcaption>
      {hidden ? (
        <p className="py-6 text-sm">{t("qrHiddenInSupport")}</p>
      ) : (
        <>
          {dataUrl ? (
            <Image
              src={dataUrl}
              alt={t("qrAlt", { table: table.name })}
              width={600}
              height={600}
              unoptimized
              className="aspect-square w-full max-w-[220px] print:max-w-[5.4cm]"
            />
          ) : (
            <Skeleton className="aspect-square w-full max-w-[220px]" />
          )}
          <p className="text-sm font-semibold">{t("qrScanToOrder")}</p>
        </>
      )}
    </figure>
  );
}
