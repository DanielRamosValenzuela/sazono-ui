"use client";

import { useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { HandCoins } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { tipLedgerApi } from "@/shared/api/tip-ledger-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { getBranchAccessList } from "@/shared/lib/branch-access";
import { formatMoney } from "@/shared/lib/format";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import type {
  MyTipsOverview,
  TipAgreement,
  TipAgreementDecision,
  TipDelivery,
  TipPendingPayment,
} from "@/shared/types/tips";
import { ConfirmButton } from "@/shared/ui/confirm-button";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import {
  AgreementTerms,
  BranchPicker,
  BucketSummary,
  PaymentTable,
  TipSection,
  useTipDates,
} from "./tip-parts";

type Scope = { token: string; branchId: string; currency: string };

function DeliveryPayments({
  token,
  branchId,
  currency,
  lineId,
  pooled,
}: Scope & { lineId: string; pooled: boolean }) {
  const t = useTranslations("MyTips");
  const query = useQuery({
    queryKey: ["tip-ledger", branchId, "delivery", lineId],
    queryFn: () => tipLedgerApi.myDelivery(token, branchId, lineId),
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
      lead={{
        label: t(pooled ? "colShareApprox" : "colShare"),
        value: (row) => row.share,
      }}
      extra={[{ label: t("colCovered"), value: (row) => row.covered }]}
    />
  );
}

function DeliveryCard({
  delivery,
  token,
  branchId,
  currency,
}: Scope & { delivery: TipDelivery }) {
  const t = useTranslations("MyTips");
  const tTips = useTranslations("Tips");
  const dates = useTipDates();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const voided = delivery.voidedAt !== null;
  const nothingReceived = Number(delivery.amount) === 0;
  const acknowledge = useMutation({
    mutationFn: () =>
      tipLedgerApi.acknowledge(token, branchId, delivery.lineId),
    onSuccess: () => toast.success(t("acknowledged")),
    onError: (error) =>
      toast.error(apiErrorMessage(error, t("acknowledgeError"))),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["tip-ledger", branchId] }),
  });

  return (
    <li className="space-y-3 rounded-2xl border border-border/70 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className={
              voided
                ? "text-xl font-semibold tabular-nums line-through"
                : "text-xl font-semibold tabular-nums"
            }
          >
            {formatMoney(delivery.amount, currency)}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("deliveredBy", {
              date: dates.moment(delivery.createdAt),
              name: delivery.deliveredByName ?? tTips("noName"),
            })}
          </p>
          <p className="text-xs text-muted-foreground">
            {tTips(`settlementMethod.${delivery.method}`)}
            {delivery.kind === "POOL"
              ? ` · ${t("fromPool", {
                  total: formatMoney(delivery.settlementTotal, currency),
                })}`
              : null}
          </p>
        </div>
        {voided ? (
          <Badge variant="destructive">{t("voided")}</Badge>
        ) : nothingReceived ? (
          <Badge variant="outline">{t("noAmount")}</Badge>
        ) : delivery.acknowledgedAt ? (
          <Badge variant="success">{t("confirmed")}</Badge>
        ) : (
          <Badge variant="warning">{t("toConfirm")}</Badge>
        )}
      </div>

      {delivery.note ? (
        <p className="text-sm break-words text-muted-foreground">
          {t("note", { note: delivery.note })}
        </p>
      ) : null}
      {voided ? (
        <p className="text-sm break-words text-muted-foreground">
          {t("voidReason", { reason: delivery.voidReason ?? "" })}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {!voided && !nothingReceived && !delivery.acknowledgedAt ? (
          <ConfirmButton
            type="button"
            className="h-11"
            confirmLabel={t("acknowledgeAgain")}
            disabled={acknowledge.isPending}
            onConfirm={() => acknowledge.mutate()}
          >
            {t("acknowledge")}
          </ConfirmButton>
        ) : null}
        <Button
          type="button"
          variant="outline"
          className="h-11"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? t("hideDetail") : t("showDetail")}
        </Button>
      </div>

      {open && delivery.kind === "POOL" ? (
        <div className="text-sm">
          <p className="font-medium">{t("participants")}</p>
          <ul className="divide-y divide-border/70">
            {delivery.participants.map((person) => (
              <li
                key={person.staffUserId}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span className="min-w-0 break-words">
                  {person.name ?? tTips("noName")}
                </span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(person.amount, currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {open ? (
        <DeliveryPayments
          token={token}
          branchId={branchId}
          currency={currency}
          lineId={delivery.lineId}
          pooled={delivery.kind === "POOL"}
        />
      ) : null}
    </li>
  );
}

function MyAgreements({
  data,
  token,
  branchId,
}: {
  data: MyTipsOverview;
  token: string;
  branchId: string;
}) {
  const t = useTranslations("MyTips");
  const dates = useTipDates();
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirm();
  const { active, pending } = data.agreements;
  const mine = pending?.members.find(
    (member) => member.staffUserId === data.staffUserId,
  );
  const mutation = useMutation({
    mutationFn: (input: {
      agreement: TipAgreement;
      decision: TipAgreementDecision;
    }) =>
      tipLedgerApi.decide(token, branchId, input.agreement.id, input.decision),
    onSuccess: (_, input) => toast.success(t(`decided.${input.decision}`)),
    onError: (error) => toast.error(apiErrorMessage(error, t("decideError"))),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["tip-ledger", branchId] }),
  });
  const ask = async (
    agreement: TipAgreement,
    decision: TipAgreementDecision,
  ) => {
    const answer = await confirm({
      title: t(`decideTitle.${decision}`),
      description: t(`decideDescription.${decision}`),
      confirmLabel: t(`action.${decision}`),
      tone: decision === "accept" ? "primary" : "destructive",
    });

    if (answer) {
      mutation.mutate({ agreement, decision });
    }
  };

  return (
    <>
      {pending ? (
        <TipSection
          title={t("pendingTitle", { version: pending.version })}
          description={
            mine?.acceptedAt
              ? t("pendingAccepted", { date: dates.moment(mine.acceptedAt) })
              : t("pendingDescription")
          }
        >
          <AgreementTerms agreement={pending} />
          <div className="flex flex-wrap gap-2">
            {mine?.acceptedAt ? null : (
              <Button
                type="button"
                className="h-11"
                disabled={mutation.isPending}
                onClick={() => void ask(pending, "accept")}
              >
                {t("action.accept")}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={mutation.isPending}
              onClick={() => void ask(pending, "reject")}
            >
              {t("action.reject")}
            </Button>
          </div>
        </TipSection>
      ) : null}

      {active ? (
        <TipSection
          title={t("activeTitle", { version: active.version })}
          description={t("activeDescription")}
        >
          <AgreementTerms agreement={active} />
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={mutation.isPending}
            onClick={() => void ask(active, "withdraw")}
          >
            {t("action.withdraw")}
          </Button>
        </TipSection>
      ) : null}

      {!active && !pending ? (
        <TipSection
          title={t("noAgreementTitle")}
          description={t("noAgreementDescription")}
        />
      ) : null}

      {dialog}
    </>
  );
}

function PendingDetail({
  payments,
  currency,
  summary,
  column,
}: {
  payments: TipPendingPayment[];
  currency: string;
  summary: (count: number) => string;
  column: string;
}) {
  const open = payments.filter((payment) => Number(payment.pending) > 0);

  if (open.length === 0) {
    return null;
  }

  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">
        {summary(open.length)}
      </summary>
      <PaymentTable
        payments={open}
        currency={currency}
        extra={[{ label: column, value: (row) => row.pending }]}
      />
    </details>
  );
}

function MyTipsContent({
  token,
  branchId,
}: {
  token: string;
  branchId: string;
}) {
  const t = useTranslations("MyTips");
  const query = useInfiniteQuery({
    queryKey: ["tip-ledger", branchId, "me"],
    queryFn: ({ pageParam }) =>
      tipLedgerApi.mine(token, branchId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextBefore ?? undefined,
  });

  if (query.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-3xl" />
        <Skeleton className="h-40 w-full rounded-3xl" />
      </div>
    );
  }

  if (!query.data) {
    return (
      <InlineAlert>{apiErrorMessage(query.error, t("error"))}</InlineAlert>
    );
  }

  const data = query.data.pages[0];
  const { own, pools, currency } = data;
  const deliveries = query.data.pages.flatMap((page) => page.deliveries);

  return (
    <div className="space-y-6">
      <TipSection title={t("ownTitle")} description={t("ownDescription")}>
        <BucketSummary bucket={own} currency={currency} />
        <PendingDetail
          payments={own.pendingPayments}
          currency={currency}
          summary={(count) => t("pendingDetail", { count })}
          column={t("colPending")}
        />
      </TipSection>

      {pools.map((pool) => (
        <TipSection
          key={pool.agreement.id}
          title={t("poolTitle", { version: pool.agreement.version })}
          description={t(
            pool.agreement.status === "ENDED"
              ? "poolEndedDescription"
              : "poolDescription",
          )}
        >
          <BucketSummary bucket={pool} currency={currency} />
          <PendingDetail
            payments={pool.servedPayments}
            currency={currency}
            summary={(count) => t("servedDetail", { count })}
            column={t("colNotShared")}
          />
        </TipSection>
      ))}

      <MyAgreements data={data} token={token} branchId={branchId} />

      <TipSection
        title={t("deliveriesTitle")}
        description={t("deliveriesDescription")}
      >
        {deliveries.length === 0 ? (
          <EmptyState icon={<HandCoins />} description={t("deliveriesEmpty")} />
        ) : (
          <ul className="space-y-3">
            {deliveries.map((delivery) => (
              <DeliveryCard
                key={delivery.lineId}
                delivery={delivery}
                token={token}
                branchId={branchId}
                currency={currency}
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
      </TipSection>
    </div>
  );
}

export function MyTipsPage() {
  const t = useTranslations("MyTips");
  const session = useAdminSession();
  const branches =
    session.user?.profileType === "staff"
      ? getBranchAccessList(session.user)
      : [];
  const [branchId, setBranchId] = useRememberedBranch(
    branches.map((branch) => branch.branchId),
  );
  const token = session.accessToken;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {t("title")}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {t("description")}
        </p>
      </header>

      {!session.isClientReady ? (
        <Skeleton className="h-40 w-full rounded-3xl" />
      ) : !branchId || !token ? (
        <p className="text-sm text-muted-foreground">{t("noBranch")}</p>
      ) : (
        <>
          <BranchPicker
            branches={branches}
            value={branchId}
            onChange={setBranchId}
          />
          <MyTipsContent key={branchId} token={token} branchId={branchId} />
        </>
      )}
    </div>
  );
}
