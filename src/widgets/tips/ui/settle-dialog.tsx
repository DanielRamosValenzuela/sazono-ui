"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { tipLedgerApi } from "@/shared/api/tip-ledger-api";
import { ApiError } from "@/shared/api/http-client";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { formatMoney } from "@/shared/lib/format";
import type {
  TipPerson,
  TipPool,
  TipSettlementMethod,
} from "@/shared/types/tips";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { CheckboxRow } from "@/shared/ui/form-controls";
import { previewSplit } from "../lib/tip-math";
import { useTipDates } from "./tip-parts";

const METHODS: TipSettlementMethod[] = [
  "CASH_DRAWER",
  "CASH_OUTSIDE",
  "TRANSFER",
];

const STALE_CODES = [
  "TIP_AMOUNT_CHANGED",
  "TIP_NOTHING_PENDING",
  "TIP_PARTICIPANT_NOT_MEMBER",
  "TIP_AGREEMENT_NOT_ACTIVE",
  "TIP_AGREEMENT_NOT_FOUND",
];

export type SettleTarget = { asOf: string } & (
  | { kind: "OWN"; person: TipPerson }
  | { kind: "POOL"; pool: TipPool }
);

export function SettleDialog({
  target,
  token,
  branchId,
  currency,
  onClose,
}: {
  target: SettleTarget;
  token: string;
  branchId: string;
  currency: string;
  onClose: () => void;
}) {
  const t = useTranslations("TipsAdmin.settle");
  const tTips = useTranslations("Tips");
  const dates = useTipDates();
  const queryClient = useQueryClient();
  const members =
    target.kind === "POOL" ? target.pool.agreement.members : [];
  const [method, setMethod] = useState<TipSettlementMethod | null>(null);
  const [participants, setParticipants] = useState(() =>
    members.map((member) => member.staffUserId),
  );
  const excluded = participants.length < members.length;
  const amount =
    target.kind === "OWN" ? target.person.amount : target.pool.amount;
  const money = formatMoney(amount, currency);
  const percentSplit =
    target.kind === "POOL" &&
    target.pool.agreement.splitMethod === "PERCENT";
  const shares = previewSplit(
    amount,
    members
      .filter((member) => participants.includes(member.staffUserId))
      .map((member) => ({
        staffUserId: member.staffUserId,
        weight: percentSplit ? Number(member.percent) : 1,
      })),
  );

  const mutation = useMutation({
    mutationFn: (note: string | undefined) => {
      const body = {
        method: method!,
        paidUpTo: target.asOf,
        expectedAmount: amount,
        ...(note ? { note } : {}),
      };

      return target.kind === "OWN"
        ? tipLedgerApi.settleOwn(token, branchId, {
            ...body,
            staffUserId: target.person.staffUserId,
          })
        : tipLedgerApi.settlePool(token, branchId, {
            ...body,
            agreementId: target.pool.agreement.id,
            participantIds: participants,
          });
    },
    onSuccess: () => {
      toast.success(t("done"));
      void queryClient.invalidateQueries({ queryKey: ["cash"] });
      onClose();
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("error")));

      if (error instanceof ApiError && STALE_CODES.includes(error.code ?? "")) {
        onClose();
      }
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["tip-ledger", branchId] }),
  });

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={
        target.kind === "OWN"
          ? t("ownTitle", { name: target.person.name ?? tTips("noName") })
          : t("poolTitle", { version: target.pool.agreement.version })
      }
      description={t("description", { date: dates.moment(target.asOf) })}
      confirmLabel={t("confirm", { amount: money })}
      confirmDisabled={
        !method || (target.kind === "POOL" && participants.length === 0)
      }
      requireReason={excluded}
      optionalReason={!excluded}
      isPending={mutation.isPending}
      onConfirm={(note) => mutation.mutate(note)}
      impact={
        <div className="space-y-4">
          <p className="text-2xl font-semibold tabular-nums">{money}</p>

          {target.kind === "POOL" ? (
            <fieldset className="space-y-2">
              <legend className="font-medium">{t("participants")}</legend>
              <p className="text-xs text-muted-foreground">
                {t("participantsHint")}
              </p>
              {members.map((member) => {
                const share = shares.get(member.staffUserId);

                return (
                  <CheckboxRow key={member.staffUserId}>
                    <input
                      type="checkbox"
                      className="size-5 shrink-0"
                      checked={participants.includes(member.staffUserId)}
                      onChange={(event) =>
                        setParticipants((current) =>
                          event.target.checked
                            ? [...current, member.staffUserId]
                            : current.filter(
                                (id) => id !== member.staffUserId,
                              ),
                        )
                      }
                    />
                    <span className="min-w-0 flex-1 break-words">
                      {member.name ?? tTips("noName")}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {share === undefined
                        ? "-"
                        : formatMoney(share, currency)}
                    </span>
                  </CheckboxRow>
                );
              })}
              {excluded ? (
                <p className="text-xs font-medium" aria-live="polite">
                  {t("noteRequired")}
                </p>
              ) : null}
            </fieldset>
          ) : null}

          <fieldset className="space-y-2">
            <legend className="font-medium">{t("method")}</legend>
            {METHODS.map((option) => (
              <CheckboxRow key={option} className="items-start">
                <input
                  type="radio"
                  name="tip-method"
                  className="mt-0.5 size-5 shrink-0"
                  checked={method === option}
                  onChange={() => setMethod(option)}
                />
                <span className="min-w-0">
                  {tTips(`settlementMethod.${option}`)}
                  <span className="block text-xs text-muted-foreground">
                    {t(`methodHelp.${option}`)}
                  </span>
                </span>
              </CheckboxRow>
            ))}
          </fieldset>
        </div>
      }
    />
  );
}
