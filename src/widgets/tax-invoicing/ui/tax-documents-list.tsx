"use client";

import { useEffect, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { taxDocumentsApi } from "@/shared/api/tax-documents-api";
import type {
  TaxDocument,
  TaxDocumentStatus,
  TaxDocumentType,
} from "@/shared/types/tax-documents";
import { FieldGroup, FieldLabel, SelectInput, TextInput } from "@/shared/ui/form-controls";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { dayBoundIso } from "@/widgets/admin-activity/ui/day-bounds";
import { OrderDetailDialog } from "@/widgets/reports/ui/order-detail-dialog";
import { TaxDocumentRow } from "./tax-document-row";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";

type TaxDocumentsListProps = {
  token: string | null;
  branchId: string;
};

type Cursor = { before: string; beforeId: string } | null;

const PAGE_SIZE = 50;
const FOLIO_DEBOUNCE_MS = 400;
const FOLIO_MAX = 2_147_483_647;
const DOCUMENT_TYPES: TaxDocumentType[] = [
  "BOLETA_AFECTA",
  "BOLETA_EXENTA",
  "NOTA_CREDITO",
];

export function TaxDocumentsList({ token, branchId }: TaxDocumentsListProps) {
  const t = useTranslations("TaxInvoicing");
  const [status, setStatus] = useState<TaxDocumentStatus | "">("");
  const [type, setType] = useState<TaxDocumentType | "">("");
  const [folioDraft, setFolioDraft] = useState("");
  const [folio, setFolio] = useState<number | undefined>(undefined);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<TaxDocument | null>(null);
  const rangeInvalid = Boolean(from && to && from > to);
  const hasFilters = Boolean(status || type || folioDraft || from || to);

  useEffect(() => {
    const parsed = Number(folioDraft);
    const timer = window.setTimeout(
      () =>
        setFolio(
          Number.isInteger(parsed) && parsed >= 1 && parsed <= FOLIO_MAX
            ? parsed
            : undefined
        ),
      FOLIO_DEBOUNCE_MS
    );

    return () => window.clearTimeout(timer);
  }, [folioDraft]);

  const query = useInfiniteQuery({
    queryKey: [
      "tax-documents",
      "list",
      branchId,
      status,
      type,
      folio,
      from,
      to,
    ],
    enabled: Boolean(token) && !rangeInvalid,
    refetchInterval: 30_000,
    initialPageParam: null as Cursor,
    queryFn: ({ pageParam }) =>
      taxDocumentsApi.list(token!, branchId, {
        status: status || undefined,
        type: type || undefined,
        folio,
        from: from ? dayBoundIso(from, false) : undefined,
        to: to ? dayBoundIso(to, true) : undefined,
        before: pageParam?.before,
        beforeId: pageParam?.beforeId,
        limit: PAGE_SIZE,
      }),
    getNextPageParam: (lastPage): Cursor | undefined => {
      const last = lastPage[lastPage.length - 1];

      return lastPage.length < PAGE_SIZE || !last
        ? undefined
        : { before: last.createdAt, beforeId: last.id };
    },
  });
  const docs = query.data?.pages.flat() ?? [];

  const clearFilters = () => {
    setStatus("");
    setType("");
    setFolioDraft("");
    setFolio(undefined);
    setFrom("");
    setTo("");
  };

  return (
    <Card variant="plain" as="section" className="space-y-4 p-4 sm:p-6">
      <div>
        <div className="flex items-center gap-1">
          <h2 className="text-lg font-semibold">{t("listTitle")}</h2>
          <LazyInfoTip label={t("retryTipLabel")}>{t("retryTip")}</LazyInfoTip>
        </div>
        <p className="text-sm text-muted-foreground">{t("listDescription")}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <FieldGroup>
          <FieldLabel htmlFor="tax-doc-status">{t("filterStatus")}</FieldLabel>
          <SelectInput
            id="tax-doc-status"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as TaxDocumentStatus | "")
            }
          >
            <option value="">{t("allStatuses")}</option>
            <option value="PENDING">{t("status.PENDING")}</option>
            <option value="ISSUED">{t("status.ISSUED")}</option>
            <option value="REJECTED">{t("status.REJECTED")}</option>
          </SelectInput>
        </FieldGroup>
        <FieldGroup>
          <FieldLabel htmlFor="tax-doc-type">{t("filterType")}</FieldLabel>
          <SelectInput
            id="tax-doc-type"
            value={type}
            onChange={(event) =>
              setType(event.target.value as TaxDocumentType | "")
            }
          >
            <option value="">{t("allTypes")}</option>
            {DOCUMENT_TYPES.map((entry) => (
              <option key={entry} value={entry}>
                {t(`types.${entry}`)}
              </option>
            ))}
          </SelectInput>
        </FieldGroup>
        <FieldGroup>
          <FieldLabel htmlFor="tax-doc-folio">{t("filterFolio")}</FieldLabel>
          <TextInput
            id="tax-doc-folio"
            inputMode="numeric"
            autoComplete="off"
            placeholder={t("folioPlaceholder")}
            value={folioDraft}
            onChange={(event) =>
              setFolioDraft(event.target.value.replace(/\D/g, "").slice(0, 10))
            }
          />
        </FieldGroup>
        <FieldGroup>
          <FieldLabel htmlFor="tax-doc-from">{t("filterFrom")}</FieldLabel>
          <TextInput
            id="tax-doc-from"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(event) => setFrom(event.target.value)}
          />
        </FieldGroup>
        <FieldGroup>
          <FieldLabel htmlFor="tax-doc-to">{t("filterTo")}</FieldLabel>
          <TextInput
            id="tax-doc-to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(event) => setTo(event.target.value)}
          />
        </FieldGroup>
      </div>
      {hasFilters ? (
        <Button
          type="button"
          variant="ghost"
          className="h-11"
          onClick={clearFilters}
        >
          {t("clearFilters")}
        </Button>
      ) : null}

      {rangeInvalid ? (
        <InlineAlert tone="warning" className="rounded-2xl px-4 py-3 text-sm">
          {t("rangeInvalid")}
        </InlineAlert>
      ) : query.isLoading ? (
        <Skeleton className="h-32 w-full rounded-2xl" />
      ) : query.isError && docs.length === 0 ? (
        <p role="alert" className="text-sm text-destructive">
          {t("listError")}
        </p>
      ) : docs.length === 0 ? (
        <EmptyState
          description={hasFilters ? t("listEmptyFiltered") : t("listEmpty")}
          className="px-0 py-6"
        />
      ) : (
        <>
          <ul className="divide-y divide-border/60 rounded-2xl border border-border/70">
            {docs.map((doc) => (
              <TaxDocumentRow
                key={doc.id}
                doc={doc}
                token={token}
                canRetry
                onOpenBill={setSelected}
              />
            ))}
          </ul>
          {query.isFetchNextPageError ? (
            <p role="alert" className="text-sm text-destructive">
              {t("loadMoreError")}
            </p>
          ) : null}
          {query.hasNextPage ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                className="h-11"
                disabled={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                {query.isFetchingNextPage ? <Spinner /> : null}
                {t("loadMore")}
              </Button>
            </div>
          ) : (
            <p className="text-center text-xs text-muted-foreground">
              {t("endOfList", { count: docs.length })}
            </p>
          )}
        </>
      )}

      <OrderDetailDialog
        token={token}
        branchId={branchId}
        billId={selected?.billId ?? null}
        orderNumber={selected?.billLabel ?? null}
        onClose={() => setSelected(null)}
      />
    </Card>
  );
}
