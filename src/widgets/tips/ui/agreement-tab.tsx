"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { tipLedgerApi } from "@/shared/api/tip-ledger-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";
import type {
  ProposeTipAgreementRequest,
  TipAgreement,
} from "@/shared/types/tips";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { CheckboxRow } from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { AgreementForm } from "./agreement-form";
import { AgreementTerms, TipSection, useTipDates } from "./tip-parts";

export function AgreementTab({
  token,
  branchId,
  canEdit,
}: {
  token: string;
  branchId: string;
  canEdit: boolean;
}) {
  const t = useTranslations("TipsAdmin.agreement");
  const tTips = useTranslations("Tips");
  const dates = useTipDates();
  const queryClient = useQueryClient();
  const viewAsLock = useViewAsLock();
  const { confirm, dialog } = useConfirm();
  const [formVersion, setFormVersion] = useState(0);
  const query = useQuery({
    queryKey: ["tip-ledger", branchId, "agreements"],
    queryFn: () => tipLedgerApi.agreements(token, branchId),
  });
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["tip-ledger", branchId] });

  const proposeMutation = useMutation({
    mutationFn: (body: ProposeTipAgreementRequest) =>
      tipLedgerApi.propose(token, branchId, body),
    onSuccess: async () => {
      toast.success(t("proposed"));
      await refresh();
      setFormVersion((value) => value + 1);
    },
    onError: (error) => toast.error(apiErrorMessage(error, t("proposeError"))),
  });

  const endMutation = useMutation({
    mutationFn: (agreement: TipAgreement) =>
      tipLedgerApi.endAgreement(token, branchId, agreement.id),
    onSuccess: () => toast.success(t("ended")),
    onError: (error) => toast.error(apiErrorMessage(error, t("endError"))),
    onSettled: refresh,
  });

  const zoneMutation = useMutation({
    mutationFn: (enabled: boolean) =>
      tipLedgerApi.updateSettings(token, branchId, enabled),
    onSuccess: () => toast.success(t("zoneSaved")),
    onError: (error) => toast.error(apiErrorMessage(error, t("zoneError"))),
    onSettled: refresh,
  });

  if (query.isLoading) {
    return <Skeleton className="h-56 w-full rounded-3xl" />;
  }

  if (!query.data) {
    return (
      <InlineAlert>{apiErrorMessage(query.error, t("error"))}</InlineAlert>
    );
  }

  const { active, pending, history, candidates, tipZoneAttribution } =
    query.data;
  const askEnd = async (agreement: TipAgreement) => {
    const proposal = agreement.status === "PENDING";
    const answer = await confirm({
      title: proposal ? t("cancelTitle") : t("endTitle"),
      description: proposal ? t("cancelDescription") : t("endDescription"),
      confirmLabel: proposal ? t("cancelProposal") : t("end"),
      tone: "destructive",
    });

    if (answer) {
      endMutation.mutate(agreement);
    }
  };
  const endButton = (agreement: TipAgreement, label: string) =>
    canEdit ? (
      <Button
        type="button"
        variant="outline"
        className="h-11"
        disabled={endMutation.isPending}
        onClick={() => void askEnd(agreement)}
      >
        {label}
      </Button>
    ) : null;

  return (
    <div className="space-y-6">
      <TipSection title={t("rulesTitle")}>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
          <li>{t("ruleOwner")}</li>
          <li>{t("ruleOwn")}</li>
          <li>{t("rulePool")}</li>
          <li>{t("ruleDeadline")}</li>
        </ul>
        <div className="flex items-start gap-2">
          <CheckboxRow className="flex-1 items-start">
            <input
              type="checkbox"
              className="mt-0.5 size-5 shrink-0"
              checked={tipZoneAttribution}
              disabled={
                !canEdit || viewAsLock.locked || zoneMutation.isPending
              }
              onChange={(event) => zoneMutation.mutate(event.target.checked)}
            />
            <span className="min-w-0">
              {t("zone")}
              <span className="block text-xs text-muted-foreground">
                {t("zoneHint")}
              </span>
            </span>
          </CheckboxRow>
          <LazyInfoTip label={t("zoneTipLabel")}>{t("zoneTip")}</LazyInfoTip>
        </div>
      </TipSection>

      {!canEdit ? (
        <InlineAlert tone="info">{t("adminOnly")}</InlineAlert>
      ) : null}

      {active ? (
        <TipSection
          title={t("activeTitle", { version: active.version })}
          description={
            active.activatedAt
              ? t("activeSince", { date: dates.day(active.activatedAt) })
              : undefined
          }
          action={endButton(active, t("end"))}
        >
          <AgreementTerms agreement={active} />
        </TipSection>
      ) : null}

      {pending ? (
        <TipSection
          title={t("pendingTitle", { version: pending.version })}
          description={t("pendingDescription", {
            accepted: pending.members.filter((member) => member.acceptedAt)
              .length,
            total: pending.members.length,
          })}
          action={endButton(pending, t("cancelProposal"))}
        >
          <AgreementTerms agreement={pending} />
        </TipSection>
      ) : null}

      {!active && !pending ? (
        <EmptyState icon={<Users />} description={t("empty")} />
      ) : null}

      {canEdit ? (
        <TipSection
          title={t("formTitle")}
          description={t("formDescription")}
        >
          <AgreementForm
            key={formVersion}
            candidates={candidates}
            base={pending ?? active}
            replacesPending={pending !== null}
            isPending={proposeMutation.isPending}
            onPropose={(body) => proposeMutation.mutate(body)}
          />
        </TipSection>
      ) : null}

      {history.length > 0 ? (
        <details className="rounded-3xl border border-border/70 bg-card px-5">
          <summary className="flex min-h-14 cursor-pointer items-center text-sm font-medium">
            {t("previous", { count: history.length })}
          </summary>
          <ul className="space-y-4 pb-5">
            {history.map((agreement) => (
              <li
                key={agreement.id}
                className="space-y-2 rounded-2xl border border-border/70 p-4"
              >
                <p className="text-sm font-medium">
                  {t("version", { version: agreement.version })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {agreement.endedAt
                    ? t("endedBy", {
                        date: dates.day(agreement.endedAt),
                        name: agreement.endedByName ?? tTips("noName"),
                      })
                    : null}
                </p>
                <AgreementTerms agreement={agreement} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {dialog}
    </div>
  );
}
