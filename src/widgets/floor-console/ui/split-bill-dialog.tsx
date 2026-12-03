"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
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
import QRCode from "qrcode";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { ApiError } from "@/shared/api/http-client";
import { paymentsApi } from "@/shared/api/payments-api";
import { formatMoney } from "@/shared/lib/format";
import type { BillSplitParticipantStatus } from "@/shared/types/billing";
import { FieldGroup, FieldLabel, TextInput } from "@/shared/ui/form-controls";

const SPLIT_MAX_PARTICIPANTS = 20;
const SPLIT_REFETCH_MS = 8000;

function buildParticipantUrl(locale: string, participantToken: string) {
  return `${window.location.origin}/${locale}/split?token=${encodeURIComponent(participantToken)}`;
}

function ParticipantQr({ url, alt }: { url: string; alt: string }) {
  const { data } = useQuery({
    queryKey: ["floor", "split-qr", url],
    queryFn: () =>
      QRCode.toDataURL(url, {
        margin: 1,
        width: 220,
        color: { dark: "#2b1f18", light: "#f7f1e8" },
      }),
  });

  if (!data) {
    return <Skeleton className="size-44 rounded-xl" />;
  }

  return (
    <Image
      src={data}
      alt={alt}
      width={176}
      height={176}
      className="size-44 rounded-xl bg-white object-contain p-2"
    />
  );
}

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

const PARTICIPANT_STATUS_VARIANT: Record<BillSplitParticipantStatus, "default" | "secondary" | "outline" | "destructive"> = {
  PENDING: "outline",
  PARTIALLY_PAID: "secondary",
  PAID: "default",
  FAILED: "destructive",
  CANCELLED: "destructive",
};

export function SplitBillDialog({
  accessToken,
  billId,
  remainingAmount,
  onClose,
}: SplitBillDialogProps) {
  const t = useTranslations("FloorConsole");
  const tStatus = useTranslations("Shared.billSplitParticipantStatus");
  const locale = useLocale();
  const queryClient = useQueryClient();

  const currentSplitQuery = useQuery({
    queryKey: ["payments", "bill-split", accessToken, billId],
    queryFn: () => paymentsApi.getCurrentBillSplit(accessToken, billId),
    staleTime: 0,
    refetchInterval: (query) => (query.state.data ? SPLIT_REFETCH_MS : false),
  });

  const [qrParticipantId, setQrParticipantId] = useState<string | null>(null);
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
      toast.success(t("splitCreateSuccess"));
      void queryClient.invalidateQueries({ queryKey: ["payments", "bill-split"] });
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError && error.status !== 400 && error.status !== 0
          ? error.message
          : t("splitCreateError")
      );
    },
  });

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
          <div
            role="alert"
            className="space-y-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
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
          </div>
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
            <p className="text-sm text-muted-foreground">{t("splitActiveHint")}</p>
            <ul className="space-y-2">
              {activeSplit.participants.map((participant, index) => {
                const name =
                  participant.displayName ||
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
                        <Badge variant={PARTICIPANT_STATUS_VARIANT[participant.status]}>
                          {tStatus(participant.status)}
                        </Badge>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="outline"
                          className="size-11 rounded-full sm:size-9"
                          aria-label={t("splitShowQr", { name })}
                          aria-pressed={isQrOpen}
                          onClick={() =>
                            setQrParticipantId(isQrOpen ? null : participant.participantId)
                          }
                        >
                          <QrCode className="size-4" />
                        </Button>
                        {canShare ? (
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            className="size-11 rounded-full sm:size-9"
                            aria-label={t("splitShareLink", { name })}
                            onClick={() => shareParticipantLink(participant.participantToken, name)}
                          >
                            <Share2 className="size-4" />
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="outline"
                          className="size-11 rounded-full sm:size-9"
                          aria-label={t("splitCopyLink")}
                          onClick={() => copyParticipantLink(participant.participantToken)}
                        >
                          <Copy className="size-4" />
                        </Button>
                      </div>
                    </div>
                    {isQrOpen ? (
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
          </div>
        ) : (
          <div className="space-y-4">
            <FieldGroup>
              <FieldLabel htmlFor="split-people-count">{t("splitPeopleLabel")}</FieldLabel>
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
                  className="rounded-full"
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
                    type="number"
                    inputMode="numeric"
                    min={0}
                    aria-label={t("splitAmountLabel", { index: index + 1 })}
                    value={participant.amount}
                    onChange={(event) =>
                      setParticipants((prev) =>
                        prev.map((p) =>
                          p.key === participant.key
                            ? { ...p, amount: event.target.value }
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
                    className="size-11 shrink-0 rounded-full text-destructive sm:size-10"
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
                className="min-h-11 rounded-full sm:min-h-8"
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
              className="w-full rounded-full"
              disabled={!canSubmit || createSplitMutation.isPending}
              onClick={() => createSplitMutation.mutate()}
            >
              {createSplitMutation.isPending ? <Spinner /> : null}
              {createSplitMutation.isPending ? t("splitSubmitting") : t("splitSubmit")}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
