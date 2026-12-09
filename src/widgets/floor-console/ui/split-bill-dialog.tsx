"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  QrCode,
  Share2,
  SplitSquareHorizontal,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/shared/lib/status-tone";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  buildParticipantUrl,
  ParticipantQr,
} from "@/features/split-share/ui/participant-qr";
import { paymentsApi } from "@/shared/api/payments-api";
import { formatMoney } from "@/shared/lib/format";
import { isRedactedValue } from "@/shared/lib/redacted-value";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";
import type { BillSplitParticipantStatus } from "@/shared/types/billing";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { FieldGroup, FieldLabel, TextInput } from "@/shared/ui/form-controls";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { InlineAlert } from "@/shared/ui/inline-alert";

const SPLIT_MAX_PARTICIPANTS = 20;
const SPLIT_REFETCH_MS = 8000;

type SplitBillDialogProps = {
  accessToken: string;
  billId: string;
  remainingAmount: string;
  onClose: () => void;
};

type ParticipantDraft = {
  key: string;
  displayName: string;
  amount: string;
};

function makeEqualParticipants(total: number, count: number): ParticipantDraft[] {
  const base = Math.floor(total / count);
  const remainder = total - base * count;

  return Array.from({ length: count }, (_, index) => ({
    key: `${Date.now()}-${index}`,
    displayName: "",
    amount: String(base + (index === count - 1 ? remainder : 0)),
  }));
}


const PAYABLE_PARTICIPANT_STATUSES: BillSplitParticipantStatus[] = [
  "PENDING",
  "PARTIALLY_PAID",
  "FAILED",
];

export function SplitBillDialog({
  accessToken,
  billId,
  remainingAmount,
  onClose,
}: SplitBillDialogProps) {
  const t = useTranslations("FloorConsole");
  const tc = useTranslations("ConfirmActions.floor.floor-split-cancel");
  const { confirm, dialog: confirmDialog } = useConfirm();
  const tStatus = useTranslations("Shared.billSplitParticipantStatus");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const viewAsLock = useViewAsLock();

  const currentSplitQuery = useQuery({
    queryKey: ["payments", "bill-split", billId],
    queryFn: () => paymentsApi.getCurrentBillSplit(accessToken, billId),
    staleTime: 0,
    refetchInterval: (query) => (query.state.data ? SPLIT_REFETCH_MS : false),
  });

  const [qrParticipantId, setQrParticipantId] = useState<string | null>(null);
  const [createdHere, setCreatedHere] = useState(false);
  const [peopleCountInput, setPeopleCountInput] = useState("2");
  const peopleCount = Math.min(
    SPLIT_MAX_PARTICIPANTS,
    Math.max(2, Math.floor(Number(peopleCountInput)) || 2)
  );
  const [participants, setParticipants] = useState<ParticipantDraft[]>(() =>
    makeEqualParticipants(Math.round(Number(remainingAmount)), 2)
  );

  const remainingAmountNumber = Math.round(Number(remainingAmount));
  const assignedAmount = participants.reduce(
    (total, participant) => total + Math.round(Number(participant.amount) || 0),
    0
  );
  const unassignedAmount = remainingAmountNumber - assignedAmount;
  const canSubmit =
    unassignedAmount === 0 && participants.every((p) => Number(p.amount) > 0);

  const createSplitMutation = useMutation({
    mutationFn: () =>
      paymentsApi.createBillSplit(accessToken, billId, {
        participants: participants.map((p) => ({
          amount: p.amount,
          ...(p.displayName.trim() ? { displayName: p.displayName.trim() } : {}),
        })),
      }),
    onSuccess: () => {
      setCreatedHere(true);
      toast.success(t("splitCreateSuccess"));
      void queryClient.invalidateQueries({ queryKey: ["payments", "bill-split"] });
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("splitCreateError")));
    },
  });

  const cancelSplitMutation = useMutation({
    mutationFn: () => paymentsApi.cancelBillSplit(accessToken, billId),
    onSuccess: () => {
      setCreatedHere(false);
      toast.success(t("splitCancelSuccess"));
      setParticipants(makeEqualParticipants(remainingAmountNumber, 2));
      setPeopleCountInput("2");
      void queryClient.invalidateQueries({ queryKey: ["payments", "bill-split"] });
      void queryClient.invalidateQueries({ queryKey: ["billing"] });
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("splitCancelError")));
    },
  });

  const requestCancelSplit = async () => {
    const accepted = await confirm({
      title: tc("title"),
      description: tc("description"),
      confirmLabel: tc("confirm"),
      tone: "destructive",
      impact: tc("impact", { amount: formatMoney(remainingAmountNumber, "CLP") }),
    });

    if (accepted !== false) {
      cancelSplitMutation.mutate();
    }
  };

  const copyParticipantLink = async (participantToken: string) => {
    try {
      await navigator.clipboard.writeText(buildParticipantUrl(locale, participantToken));
      toast.success(t("splitLinkCopied"));
    } catch {
      toast.error(t("splitLinkCopyError"));
    }
  };

  const shareParticipantLink = async (participantToken: string, name: string) => {
    try {
      await navigator.share({
        title: name,
        url: buildParticipantUrl(locale, participantToken),
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        void copyParticipantLink(participantToken);
      }
    }
  };

  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const activeSplit = currentSplitQuery.data;
  const linksHidden =
    viewAsLock.locked ||
    Boolean(
      activeSplit?.participants.some((participant) =>
        isRedactedValue(participant.participantToken),
      ),
    );
  const isLoading = currentSplitQuery.isPending;
  const paidCount = activeSplit
    ? activeSplit.participants.filter((p) => p.status === "PAID").length
    : 0;
  const paidAmountTotal = activeSplit
    ? activeSplit.participants.reduce((sum, p) => sum + Number(p.paidAmount), 0)
    : 0;
  const allocatedAmountTotal = activeSplit
    ? activeSplit.participants.reduce((sum, p) => sum + Number(p.allocatedAmount), 0)
    : 0;

  const paidSignature = activeSplit
    ? `${activeSplit.status}:${paidCount}:${paidAmountTotal}`
    : "";
  const previousPaidSignature = useRef<string | null>(null);
  useEffect(() => {
    if (previousPaidSignature.current !== null && previousPaidSignature.current !== paidSignature) {
      void queryClient.invalidateQueries({ queryKey: ["billing"] });
      void queryClient.invalidateQueries({ queryKey: ["floor", "tables"] });
    }
    previousPaidSignature.current = paidSignature;
  }, [paidSignature, queryClient]);
  const splitPayable = activeSplit
    ? activeSplit.participants.reduce(
        (total, participant) =>
          PAYABLE_PARTICIPANT_STATUSES.includes(participant.status)
            ? total +
              Math.max(
                0,
                Math.round(Number(participant.allocatedAmount)) -
                  Math.round(Number(participant.paidAmount)),
              )
            : total,
        0,
      )
    : 0;
  const splitOutOfSync = Boolean(activeSplit) && splitPayable !== remainingAmountNumber;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg gap-5">
        <DialogHeader>
          <DialogTitle>{t("splitTitle")}</DialogTitle>
          <DialogDescription>{t("splitDescription")}</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : currentSplitQuery.isError && !activeSplit ? (
          <InlineAlert
            role="alert"
            tone="danger"
            className="space-y-3 rounded-2xl p-4 text-sm"
          >
            <p>{t("splitLoadError")}</p>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 rounded-full"
              onClick={() => void currentSplitQuery.refetch()}
            >
              {t("splitRetry")}
            </Button>
          </InlineAlert>
        ) : activeSplit ? (
          <div className="space-y-3">
            <div
              className={
                activeSplit.status === "PAID"
                  ? "flex items-start gap-2 rounded-xl bg-emerald-500/12 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300"
                  : "rounded-xl bg-muted/60 px-3 py-2 text-sm text-foreground"
              }
              aria-live="polite"
            >
              {activeSplit.status === "PAID" ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              ) : null}
              <div>
                <p className="font-medium">
                  {activeSplit.status === "PAID"
                    ? t("splitAllPaid")
                    : t("splitPaidProgress", {
                        paid: paidCount,
                        total: activeSplit.participants.length,
                      })}
                </p>
                <p className="text-xs">
                  {t("splitPaidAmount", {
                    paid: formatMoney(paidAmountTotal, "CLP"),
                    total: formatMoney(allocatedAmountTotal, "CLP"),
                  })}
                </p>
              </div>
            </div>
            {activeSplit.createdBySource === "DINER" ? (
              <Badge variant="outline">{t("splitCreatedByDiner")}</Badge>
            ) : null}
            <p className="text-sm text-muted-foreground">
              {t(
                linksHidden
                  ? "qrHiddenInSupport"
                  : createdHere
                    ? "splitCreatedHint"
                    : "splitActiveHint",
              )}
            </p>
            {splitOutOfSync ? (
              <p
                role="alert"
                className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {t("splitOutOfSync", {
                  amount: formatMoney(remainingAmountNumber, "CLP"),
                })}
              </p>
            ) : null}
            <ul className="space-y-2">
              {activeSplit.participants.map((participant, index) => {
                const itemLabel =
                  activeSplit.splitMode === "BY_ITEM" && index < 2
                    ? t(
                        index === 0
                          ? "splitParticipantItemsLabel"
                          : "splitParticipantRestLabel"
                      )
                    : null;
                const name =
                  participant.displayName ||
                  itemLabel ||
                  t("splitParticipantFallback", { index: index + 1 });
                const isQrOpen = qrParticipantId === participant.participantId;

                return (
                  <li
                    key={participant.participantId}
                    className="rounded-2xl border border-border/70 bg-background/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatMoney(participant.allocatedAmount, "CLP")}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge variant={statusTone(participant.status)}>
                          {tStatus(participant.status)}
                        </Badge>
                        {linksHidden ? null : (
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            className="size-11 pointer-fine:sm:size-9"
                            aria-label={t("splitShowQr", { name })}
                            aria-pressed={isQrOpen}
                            onClick={() =>
                              setQrParticipantId(isQrOpen ? null : participant.participantId)
                            }
                          >
                            <QrCode className="size-4" />
                          </Button>
                        )}
                        {canShare && !linksHidden ? (
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            className="size-11 pointer-fine:sm:size-9"
                            aria-label={t("splitShareLink", { name })}
                            onClick={() => shareParticipantLink(participant.participantToken, name)}
                          >
                            <Share2 className="size-4" />
                          </Button>
                        ) : null}
                        {linksHidden ? null : (
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            className="size-11 pointer-fine:sm:size-9"
                            aria-label={t("splitCopyLink")}
                            onClick={() => copyParticipantLink(participant.participantToken)}
                          >
                            <Copy className="size-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    {isQrOpen && !linksHidden ? (
                      <div className="mt-3 flex flex-col items-center gap-1.5">
                        <ParticipantQr
                          url={buildParticipantUrl(locale, participant.participantToken)}
                          alt={t("splitQrAlt", { name })}
                        />
                        <p className="text-xs text-muted-foreground">{t("splitQrHint")}</p>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-full rounded-full text-destructive hover:text-destructive"
              disabled={cancelSplitMutation.isPending}
              onClick={() => void requestCancelSplit()}
            >
              {cancelSplitMutation.isPending ? <Spinner /> : null}
              {t("splitCancel")}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <FieldGroup>
              <div className="flex items-center gap-1">
                <FieldLabel htmlFor="split-people-count">{t("splitPeopleLabel")}</FieldLabel>
                <LazyInfoTip label={t("infoSplitLabel")}>
                  <p>{t("infoSplitText")}</p>
                </LazyInfoTip>
              </div>
              <div className="flex gap-2">
                <TextInput
                  id="split-people-count"
                  type="number"
                  min={2}
                  max={SPLIT_MAX_PARTICIPANTS}
                  inputMode="numeric"
                  value={peopleCountInput}
                  onChange={(event) => setPeopleCountInput(event.target.value)}
                  onBlur={() => setPeopleCountInput(String(peopleCount))}
                  className="w-24"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setParticipants(
                      makeEqualParticipants(remainingAmountNumber, peopleCount)
                    )
                  }
                >
                  <SplitSquareHorizontal className="size-4" />
                  {t("splitEven")}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("splitMaxPeople", { max: SPLIT_MAX_PARTICIPANTS })}
              </p>
            </FieldGroup>

            <div className="space-y-2">
              {participants.map((participant, index) => (
                <div key={participant.key} className="flex items-center gap-2">
                  <TextInput
                    aria-label={t("splitNameLabel", { index: index + 1 })}
                    placeholder={t("splitParticipantFallback", { index: index + 1 })}
                    value={participant.displayName}
                    onChange={(event) =>
                      setParticipants((prev) =>
                        prev.map((p) =>
                          p.key === participant.key
                            ? { ...p, displayName: event.target.value }
                            : p
                        )
                      )
                    }
                    className="flex-1"
                  />
                  <TextInput
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label={t("splitAmountLabel", { index: index + 1 })}
                    value={participant.amount}
                    onChange={(event) =>
                      setParticipants((prev) =>
                        prev.map((p) =>
                          p.key === participant.key
                            ? {
                                ...p,
                                amount: event.target.value
                                  .replace(/\D/g, "")
                                  .replace(/^0+(?=\d)/, "")
                                  .slice(0, 9),
                              }
                            : p
                        )
                      )
                    }
                    className="w-32"
                  />
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="size-11 shrink-0 text-destructive pointer-fine:sm:size-10"
                    aria-label={t("splitRemoveParticipant", { index: index + 1 })}
                    disabled={participants.length <= 2}
                    onClick={() =>
                      setParticipants((prev) => prev.filter((p) => p.key !== participant.key))
                    }
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ))}

              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11 sm:min-h-8"
                disabled={participants.length >= SPLIT_MAX_PARTICIPANTS}
                onClick={() =>
                  setParticipants((prev) => [
                    ...prev,
                    { key: `${Date.now()}-${prev.length}`, displayName: "", amount: "0" },
                  ])
                }
              >
                {t("splitAddParticipant")}
              </Button>
            </div>

            <div
              role="status"
              className={
                unassignedAmount === 0
                  ? "flex items-center gap-2 rounded-xl bg-emerald-500/12 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300"
                  : "flex items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
              }
            >
              {unassignedAmount === 0 ? (
                <CheckCircle2 className="size-4 shrink-0" />
              ) : (
                <AlertCircle className="size-4 shrink-0" />
              )}
              {unassignedAmount === 0
                ? t("splitBalanced")
                : unassignedAmount > 0
                  ? t("splitUnbalanced", { amount: formatMoney(unassignedAmount, "CLP") })
                  : t("splitOverassigned", { amount: formatMoney(-unassignedAmount, "CLP") })}
            </div>

            <Button
              type="button"
              size="lg"
              className="w-full"
              title={viewAsLock.title}
              disabled={!canSubmit || createSplitMutation.isPending || viewAsLock.locked}
              onClick={() => createSplitMutation.mutate()}
            >
              {createSplitMutation.isPending ? <Spinner /> : null}
              {createSplitMutation.isPending ? t("splitSubmitting") : t("splitSubmit")}
            </Button>
          </div>
        )}
        {confirmDialog}
      </DialogContent>
    </Dialog>
  );
}
