"use client";

import { useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { History } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { tipLedgerApi } from "@/shared/api/tip-ledger-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { formatMoney } from "@/shared/lib/format";
import type { TipSettlement } from "@/shared/types/tips";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { PaymentTable, useTipDates } from "./tip-parts";

function SettlementPayments({
  token,
  branchId,
  settlementId,
  currency,
}: {
  token: string;
  branchId: string;
  settlementId: string;
  currency: string;
}) {
  const t = useTranslations("TipsAdmin.history");
  const query = useQuery({
    queryKey: ["tip-ledger", branchId, "settlement", settlementId],
    queryFn: () => tipLedgerApi.settlement(token, branchId, settlementId),
  });

  if (query.isLoading) {
    return <Skeleton className="h-24 w-full rounded-xl" />;
  }

  if (!query.data) {
    return (
      <InlineAlert>{apiErrorMessage(query.error, t("error"))}</InlineAlert>
    );
  }

  return (
    <PaymentTable
      payments={query.data.payments}
      currency={currency}
      extra={[{ label: t("colCovered"), value: (row) => row.covered }]}
    />
  );
}

function SettlementCard({
  settlement,
  token,
  branchId,
  currency,
  onVoid,
  voidDisabled,
}: {
  settlement: TipSettlement;
  token: string;
  branchId: string;
  currency: string;
  onVoid: () => void;
  voidDisabled: boolean;
}) {
  const t = useTranslations("TipsAdmin.history");
  const tTips = useTranslations("Tips");
  const dates = useTipDates();
  const [open, setOpen] = useState(false);
  const voided = settlement.voidedAt !== null;

  return (
    <li className="space-y-3 rounded-3xl border border-border/70 bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p
            className={
              voided
                ? "text-xl font-semibold tabular-nums line-through"
                : "text-xl font-semibold tabular-nums"
            }
          >
            {formatMoney(settlement.total, currency)}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("registeredBy", {
              date: dates.moment(settlement.createdAt),
              name: settlement.createdByName ?? tTips("noName"),
            })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">
            {settlement.kind === "POOL"
              ? t("pool", { version: settlement.agreementVersion ?? 0 })
              : t("own")}
          </Badge>
          <Badge variant="outline">
            {tTips(`settlementMethod.${settlement.method}`)}
          </Badge>
          {voided ? (
            <Badge variant="destructive">{t("voided")}</Badge>
          ) : null}
        </div>
      </div>

      <ul className="divide-y divide-border/70 text-sm">
        {settlement.lines.map((line) => (
          <li
            key={line.id}
            className="flex flex-wrap items-center justify-between gap-2 py-2"
          >
            <span className="min-w-0 break-words">
              {line.name ?? tTips("noName")}
            </span>
            <span className="flex items-center gap-2">
              {voided ? null : Number(line.amount) === 0 ? (
                <Badge variant="outline">{t("noAmount")}</Badge>
              ) : line.acknowledgedAt ? (
                <Badge variant="success">{t("acknowledged")}</Badge>
              ) : (
                <Badge variant="neutral">{t("notAcknowledged")}</Badge>
              )}
              <span className="font-semibold tabular-nums">
                {formatMoney(line.amount, currency)}
              </span>
            </span>
          </li>
        ))}
      </ul>

      {settlement.note ? (
        <p className="text-sm break-words text-muted-foreground">
          {t("note", { note: settlement.note })}
        </p>
      ) : null}
      {settlement.voidedAt ? (
        <InlineAlert tone="warning" className="rounded-xl p-3 break-words">
          {t("voidedBy", {
            date: dates.moment(settlement.voidedAt),
            name: settlement.voidedByName ?? tTips("noName"),
            reason: settlement.voidReason ?? "",
          })}
        </InlineAlert>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open
            ? t("hidePayments")
            : t("showPayments", { count: settlement.paymentCount })}
        </Button>
        {voided ? null : (
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            disabled={voidDisabled}
            onClick={onVoid}
          >
            {t("void")}
          </Button>
        )}
      </div>

      {open ? (
        <SettlementPayments
          token={token}
          branchId={branchId}
          settlementId={settlement.id}
          currency={currency}
        />
      ) : null}
    </li>
  );
}

export function HistoryTab({
  token,
  branchId,
}: {
  token: string;
  branchId: string;
}) {
  const t = useTranslations("TipsAdmin.history");
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirm();
  const overview = useQuery({
    queryKey: ["tip-ledger", branchId, "overview"],
    queryFn: () => tipLedgerApi.overview(token, branchId),
  });
  const query = useInfiniteQuery({
    queryKey: ["tip-ledger", branchId, "history"],
    queryFn: ({ pageParam }) =>
      tipLedgerApi.settlements(token, branchId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextBefore ?? undefined,
  });

  const voidMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      tipLedgerApi.voidSettlement(token, branchId, id, reason),
    onSuccess: () => {
      toast.success(t("voidDone"));
      void queryClient.invalidateQueries({ queryKey: ["cash"] });
    },
    onError: (error) => toast.error(apiErrorMessage(error, t("voidError"))),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["tip-ledger", branchId] }),
  });

  if (query.isLoading || overview.isLoading) {
    return <Skeleton className="h-56 w-full rounded-3xl" />;
  }

  if (!query.data) {
    return (
      <InlineAlert>{apiErrorMessage(query.error, t("error"))}</InlineAlert>
    );
  }

  const currency = overview.data?.currency ?? "CLP";
  const settlements = query.data.pages.flatMap((page) => page.settlements);
  const askVoid = async (settlement: TipSettlement) => {
    const answer = await confirm({
      title: t("voidTitle", {
        amount: formatMoney(settlement.total, currency),
      }),
      description:
        settlement.method === "CASH_DRAWER"
          ? t("voidDrawerDescription")
          : t("voidDescription"),
      confirmLabel: t("voidConfirm"),
      tone: "destructive",
      requireReason: true,
    });

    if (answer && answer.reason) {
      voidMutation.mutate({ id: settlement.id, reason: answer.reason });
    }
  };

  return (
    <div className="space-y-4">
      {settlements.length === 0 ? (
        <EmptyState icon={<History />} description={t("empty")} />
      ) : (
        <ul className="space-y-4">
          {settlements.map((settlement) => (
            <SettlementCard
              key={settlement.id}
              settlement={settlement}
              token={token}
              branchId={branchId}
              currency={currency}
              voidDisabled={voidMutation.isPending}
              onVoid={() => void askVoid(settlement)}
            />
          ))}
        </ul>
      )}
      {query.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={query.isFetchingNextPage}
          onClick={() => query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? <Spinner /> : null}
          {t("more")}
        </Button>
      ) : null}

      {dialog}
    </div>
  );
}
