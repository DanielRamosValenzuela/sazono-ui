"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, CircleAlert, Printer, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { PrintActionButton } from "@/features/bill-print/ui/print-action-button";
import { ApprovalPinAlert } from "@/features/approval-pin/ui/approval-pin-alert";
import { useApprovalPinFeedback } from "@/features/approval-pin/model/use-approval-pin-feedback";
import { billPrintApi } from "@/shared/api/bill-print-api";
import { ApiError } from "@/shared/api/http-client";
import { refundsApi } from "@/shared/api/refunds-api";
import { formatMoney } from "@/shared/lib/format";
import { newIdempotencyKey } from "@/shared/lib/idempotency";
import type { OrderDetailPayment } from "@/shared/types/reports";
import {
  REFUND_REASON_CODES,
  REFUND_REASON_MAX_LENGTH,
  REFUND_REASON_MIN_LENGTH,
  type CreateRefundItemsRequest,
  type CreateRefundRequest,
  type RefundApprovalRequirement,
  type RefundReasonCode,
  type RefundResult,
} from "@/shared/types/refunds";
import {
  CheckboxRow,
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { RefundCancelOrders } from "./refund-cancel-orders";
import { RefundItemsPicker } from "./refund-items-picker";
import { RefundStatusPanel } from "./refund-status-panel";
import { DetailGrid } from "./report-parts";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

const POLL_INTERVAL_MS = 3000;

type RefundDialogProps = {
  token: string | null;
  branchId: string;
  payment: OrderDetailPayment | null;
  orderNumber: string | null;
  activeOrders?: { id: string; status: string }[];
  onClose: () => void;
};

const AMOUNT_PATTERN = /^[1-9]\d{0,9}$/;
const PIN_PATTERN = /^\d{4,6}$/;
const INVISIBLE_PATTERN = /[\s​-‍⁠﻿]/g;
const CONTROL_PATTERN = /\p{Cc}/u;
const APPROVAL_ERROR_CODES = [
  "REFUND_PIN_INVALID",
  "REFUND_PIN_LOCKED",
  "REFUND_APPROVER_INVALID",
  "REFUND_APPROVAL_BLOCKED",
];

function errorDetails(error: unknown) {
  if (!(error instanceof ApiError)) {
    return { status: 0, code: null, payload: null };
  }

  const payload =
    typeof error.details === "object" && error.details !== null
      ? (error.details as Record<string, unknown>)
      : null;

  return {
    status: error.status,
    code: typeof payload?.code === "string" ? payload.code : null,
    payload,
  };
}

export function RefundDialog({
  token,
  branchId,
  payment,
  orderNumber,
  activeOrders,
  onClose,
}: RefundDialogProps) {
  const t = useTranslations("Refunds");
  const [pending, setPending] = useState(false);

  return (
    <Dialog
      open={payment !== null}
      onOpenChange={(open) => !open && !pending && onClose()}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader className="pr-8">
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {orderNumber
              ? t("description", { order: orderNumber })
              : t("descriptionGeneric")}
          </DialogDescription>
        </DialogHeader>
        {payment ? (
          <RefundForm
            key={payment.id}
            token={token}
            branchId={branchId}
            payment={payment}
            activeOrders={activeOrders}
            onClose={onClose}
            onPendingChange={setPending}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

type RefundFormProps = {
  token: string | null;
  branchId: string;
  payment: OrderDetailPayment;
  activeOrders?: { id: string; status: string }[];
  onClose: () => void;
  onPendingChange: (pending: boolean) => void;
};

function RefundForm({
  token,
  branchId,
  payment,
  activeOrders,
  onClose,
  onPendingChange,
}: RefundFormProps) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("Refunds");
  const tReports = useTranslations("Reports");
  const tPrint = useTranslations("BillPrint");
  const queryClient = useQueryClient();
  const [idempotencyKey] = useState(newIdempotencyKey);
  const [amount, setAmount] = useState("");
  const [reasonCode, setReasonCode] = useState<RefundReasonCode | "">("");
  const [reasonText, setReasonText] = useState("");
  const [tipChoice, setTipChoice] = useState<boolean | null>(null);
  const [approval, setApproval] = useState<RefundApprovalRequirement | null>(
    null,
  );
  const [approverId, setApproverId] = useState("");
  const [pin, setPin] = useState("");
  const approvalFeedback = useApprovalPinFeedback(approverId);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RefundResult | null>(null);
  const [registerManual, setRegisterManual] = useState(false);
  const [mode, setMode] = useState<"amount" | "items">("amount");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [waste, setWaste] = useState<Record<string, boolean>>({});

  const stateQuery = useQuery({
    queryKey: ["reports", "refund-state", branchId, payment.id],
    enabled: Boolean(token),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchInterval: () =>
      result?.refund.status === "PENDING" ? POLL_INTERVAL_MS : false,
    queryFn: () => refundsApi.listForPayment(token!, branchId, payment.id),
  });
  const state = stateQuery.data;
  const billId = state?.payment.billId ?? null;
  const itemsMode = mode === "items";
  const linesQuery = useQuery({
    queryKey: ["reports", "refund-items", branchId, billId],
    enabled: Boolean(token) && itemsMode && billId !== null,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    queryFn: () => refundsApi.listItems(token!, branchId, billId!),
  });
  const selection = Object.entries(quantities)
    .filter(([, quantity]) => quantity > 0)
    .map(([billItemId, quantity]) => ({
      billItemId,
      quantity,
      kitchenWaste: waste[billItemId] ?? false,
    }));
  const liveRefund = result
    ? (state?.refunds.find(
        (item) => item.refundId === result.refund.refundId,
      ) ?? result.refund)
    : null;
  const liveStatus = liveRefund?.status ?? null;
  const refundable = state?.payment.refundable;
  const tipAvailable = Number(refundable?.tip ?? 0) > 0;
  const tipOn =
    tipAvailable && (tipChoice ?? state?.settings.refundTipDefault ?? false);
  const previewQuery = useQuery({
    queryKey: [
      "reports",
      "refund-items-preview",
      branchId,
      payment.id,
      tipOn,
      selection.map((item) => `${item.billItemId}:${item.quantity}`).join(","),
    ],
    enabled:
      Boolean(token) && itemsMode && billId !== null && selection.length > 0,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    queryFn: () =>
      refundsApi.previewItems(token!, branchId, billId!, {
        paymentId: payment.id,
        items: selection.map(({ billItemId, quantity }) => ({
          billItemId,
          quantity,
        })),
        refundTip: tipOn,
      }),
  });
  const preview = selection.length > 0 ? previewQuery.data : undefined;
  const previewTotal = preview ? Number(preview.total) : null;
  const maxAmount = Number(
    (tipOn ? refundable?.total : refundable?.consumption) ?? 0,
  );
  const amountValue = AMOUNT_PATTERN.test(amount) ? Number(amount) : null;
  const amountError =
    amount !== "" && (amountValue === null || amountValue > maxAmount);
  const reasonTrimmed = reasonText.trim();
  const reasonValid =
    reasonTrimmed.length >= REFUND_REASON_MIN_LENGTH &&
    reasonTrimmed.length <= REFUND_REASON_MAX_LENGTH &&
    reasonTrimmed.replace(INVISIBLE_PATTERN, "").length >=
      REFUND_REASON_MIN_LENGTH &&
    !CONTROL_PATTERN.test(reasonTrimmed);
  const dailyLimit = state?.dailyLimit ?? null;
  const requestedAmount = itemsMode ? previewTotal : amountValue;
  const overDailyLimit =
    dailyLimit !== null &&
    requestedAmount !== null &&
    requestedAmount > Number(dailyLimit.remaining);
  const approvalReady =
    approval === null || (approverId !== "" && PIN_PATTERN.test(pin));
  const canManage = state?.eligibility.canManageGateway ?? false;
  const method =
    registerManual && state?.eligibility.method === "GATEWAY"
      ? "MANUAL_EXTERNAL"
      : (state?.eligibility.method ?? null);
  const allowed = state?.eligibility.allowed ?? false;
  const amountReady = itemsMode
    ? previewTotal !== null && previewTotal > 0 && !previewQuery.isFetching
    : amountValue !== null && amountValue <= maxAmount;
  const canSubmit =
    allowed &&
    amountReady &&
    reasonCode !== "" &&
    reasonValid &&
    approvalReady &&
    !(approval !== null && approvalFeedback.isLocked);

  const errorMessage = (code: string | null, status: number) => {
    if (code && t.has(`errors.${code}`)) {
      return t(`errors.${code}`);
    }

    if (status === 0) {
      return t("errors.network");
    }

    if (status === 400) {
      return t("errors.validation");
    }

    if (status === 403) {
      return t("errors.forbidden");
    }

    return t("errors.generic");
  };

  const mutation = useMutation({
    mutationFn: () => {
      if (itemsMode) {
        const itemsBody: CreateRefundItemsRequest = {
          paymentId: payment.id,
          items: selection,
          reasonCode: reasonCode as RefundReasonCode,
          reasonText: reasonTrimmed,
          refundTip: tipOn,
          ...(registerManual ? { registerAsManual: true } : {}),
          ...(approval
            ? { approverStaffUserId: approverId, approverPin: pin }
            : {}),
        };

        return refundsApi.createItems(
          token!,
          branchId,
          billId!,
          idempotencyKey,
          itemsBody,
        );
      }

      const body: CreateRefundRequest = {
        amount,
        reasonCode: reasonCode as RefundReasonCode,
        reasonText: reasonTrimmed,
        refundTip: tipOn,
        ...(registerManual ? { registerAsManual: true } : {}),
        ...(approval
          ? { approverStaffUserId: approverId, approverPin: pin }
          : {}),
      };

      return refundsApi.create(
        token!,
        branchId,
        payment.id,
        idempotencyKey,
        body,
      );
    },
    onSuccess: (data) => {
      setResult(data);
      setError(null);
      approvalFeedback.clear();
      toast.success(
        t(data.idempotentReplay ? "toastReplay" : "toastSuccess", {
          amount: formatMoney(data.refund.amount),
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
      void queryClient.invalidateQueries({
        queryKey: ["admin", "branch-analytics"],
      });
    },
    onError: (failure) => {
      const { status, code, payload } = errorDetails(failure);

      if (code === "REFUND_NEEDS_APPROVAL" && payload) {
        const approvers = Array.isArray(payload.approvers)
          ? (payload.approvers as RefundApprovalRequirement["approvers"])
          : [];

        setApproval({
          limit: String(payload.limit ?? "0"),
          dayRefunded: String(payload.dayRefunded ?? "0"),
          requiredTotal: String(payload.requiredTotal ?? "0"),
          approvers,
        });
        setApproverId(approvers.length === 1 ? approvers[0].staffUserId : "");
        setPin("");
        setError(null);
        return;
      }

      if (approvalFeedback.capture(failure)) {
        setPin("");
        setError(null);
        return;
      }

      if (code && APPROVAL_ERROR_CODES.includes(code)) {
        setPin("");
      }

      if (status === 400 || status === 409) {
        void stateQuery.refetch();
        void linesQuery.refetch();
      }

      setError(errorMessage(code, status));
    },
  });

  const isPending = mutation.isPending;

  useEffect(() => {
    if (liveStatus && liveStatus !== "PENDING") {
      void queryClient.invalidateQueries({ queryKey: ["reports"] });
    }
  }, [liveStatus, queryClient]);

  useEffect(() => {
    onPendingChange(isPending);

    return () => onPendingChange(false);
  }, [isPending, onPendingChange]);

  const resetApproval = () => {
    setApproval(null);
    setApproverId("");
    setPin("");
  };

  const submit = () => {
    if (!canSubmit || mutation.isPending) {
      return;
    }

    setError(null);
    mutation.mutate();
  };

  if (result && liveRefund) {
    const gatewayRefund = liveRefund.method === "GATEWAY";
    const settled = liveRefund.status === "SUCCEEDED";

    return (
      <div className="space-y-4">
        <div
          role="status"
          className="space-y-2 rounded-2xl border border-border/70 bg-muted/40 p-4"
        >
          <p className="font-semibold">
            {settled
              ? t(result.idempotentReplay ? "doneReplay" : "done", {
                  amount: formatMoney(result.refund.amount),
                })
              : liveRefund.status === "PENDING"
                ? t("processing", { amount: formatMoney(result.refund.amount) })
                : t("notDone", { amount: formatMoney(result.refund.amount) })}
          </p>
          {gatewayRefund ? (
            <>
              {liveRefund.status === "PENDING" ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Spinner /> {t("processingHint")}
                </p>
              ) : null}
              <RefundStatusPanel
                token={token}
                refund={liveRefund}
                canManage={canManage}
                onSettled={(next) => {
                  setResult(next);
                  void stateQuery.refetch();
                }}
              />
              {settled && state?.payment.provider === "TRANSBANK" ? (
                <p className="text-sm text-muted-foreground">
                  {t("transbankDelay")}
                </p>
              ) : null}
            </>
          ) : result.cashToHandOver !== null ? (
            <p className="flex items-center gap-2 text-base font-semibold">
              <Banknote className="size-5 shrink-0" aria-hidden="true" />
              {t("cashToHandOver", {
                amount: formatMoney(result.cashToHandOver),
              })}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">{t("externalDone")}</p>
          )}
          {result.billActiveOrders > 0 ? (
            <p className="flex items-start gap-2 text-sm text-destructive">
              <TriangleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              {t("activeOrders", { count: result.billActiveOrders })}
            </p>
          ) : null}
          {result.billActiveOrders > 0 && activeOrders && activeOrders.length > 0 ? (
            <RefundCancelOrders token={token} branchId={branchId} orders={activeOrders} />
          ) : null}
        </div>
        {settled ? (
          <PrintActionButton
            token={token}
            branchId={branchId}
            label={tPrint("creditNote")}
            icon={<Printer aria-hidden="true" />}
            run={(printerId) =>
              billPrintApi.printCreditNote(
                token!,
                branchId,
                liveRefund.refundId,
                printerId
              )
            }
          />
        ) : null}
        <DialogFooter>
          <Button className="h-11" onClick={onClose}>
            {t("close")}
          </Button>
        </DialogFooter>
      </div>
    );
  }

  if (stateQuery.isLoading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    );
  }

  if (stateQuery.isError || !state || !refundable) {
    const { status, code } = errorDetails(stateQuery.error);

    return (
      <InlineAlert
        role="alert"
        tone="danger"
        className="flex flex-col items-center gap-3 rounded-2xl px-6 py-8 text-center text-base text-foreground"
      >
        <CircleAlert className="size-6 text-destructive" aria-hidden="true" />
        <p className="font-semibold text-destructive">
          {errorMessage(code, status)}
        </p>
        <Button
          variant="outline"
          className="h-11"
          onClick={() => void stateQuery.refetch()}
        >
          {t("retry")}
        </Button>
      </InlineAlert>
    );
  }

  const methodLabel = tReports(`methods.${payment.method}`);
  const isGateway = state.payment.provider !== "MANUAL";
  const nothingLeft = Number(refundable.total) <= 0;
  const deniedMessage = state.eligibility.deniedCode
    ? t.has(`denied.${state.eligibility.deniedCode}`)
      ? t(`denied.${state.eligibility.deniedCode}`)
      : (state.eligibility.deniedMessage ?? t("errors.forbidden"))
    : null;
  const fieldsDisabled = !allowed || nothingLeft || mutation.isPending;
  const fullLabel = t("fillMax", { amount: formatMoney(maxAmount) });

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <DetailGrid
        className="grid-cols-2 rounded-2xl border border-border/70 bg-muted/40 p-4"
        items={[
          [
            t("summaryMethod"),
            state.payment.disputed ? (
              <span className="inline-flex items-center gap-2">
                {methodLabel}
                <Badge variant="destructive">{t("disputed")}</Badge>
              </span>
            ) : (
              methodLabel
            ),
          ],
          [t("summaryCharged"), formatMoney(state.payment.amount)],
          [t("summaryTip"), formatMoney(state.payment.tipAmount)],
          [t("summaryRefunded"), formatMoney(state.payment.refundedAmount)],
          [
            t("summaryMax"),
            t("summaryMaxValue", {
              total: formatMoney(refundable.total),
              consumption: formatMoney(refundable.consumption),
              tip: formatMoney(refundable.tip),
            }),
          ],
        ]}
      />

      {deniedMessage ? (
        <InlineAlert role="alert" className="flex items-start gap-2 rounded-xl px-3 py-2 text-sm">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {deniedMessage}
        </InlineAlert>
      ) : nothingLeft ? (
        <p className="text-sm text-muted-foreground">{t("nothingLeft")}</p>
      ) : method === "GATEWAY" ? (
        <p
          role="note"
          className="flex items-start gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-sm"
        >
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            {t("noticeGatewayAuto", { provider: state.payment.provider })}
            {state.payment.provider === "TRANSBANK" ? (
              <span className="mt-1 block">{t("transbankDelay")}</span>
            ) : null}
            {state.payment.provider === "TRANSBANK" &&
            (state.payment.installments ?? 0) > 1 ? (
              <span className="mt-1 block font-medium">
                {t("transbankInstallments", {
                  count: state.payment.installments ?? 0,
                })}
              </span>
            ) : null}
          </span>
        </p>
      ) : method === "MANUAL_EXTERNAL" ? (
        <InlineAlert tone="warning" role="note" className="flex items-start gap-2 rounded-xl px-3 py-2 text-sm">
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            {isGateway
              ? t("noticeGateway", { provider: state.payment.provider })
              : t("noticeExternal")}
          </span>
        </InlineAlert>
      ) : null}

      {canManage && allowed && state.eligibility.method === "GATEWAY" ? (
        <CheckboxRow className="py-3 sm:py-2.5">
          <input
            type="checkbox"
            className="size-5 cursor-pointer sm:size-4"
            checked={registerManual}
            disabled={mutation.isPending}
            onChange={(event) => setRegisterManual(event.target.checked)}
          />
          <span>
            {t("registerManual")}
            <span className="block text-xs text-muted-foreground">
              {t("registerManualHint")}
            </span>
          </span>
        </CheckboxRow>
      ) : null}

      <div
        role="group"
        aria-label={t("title")}
        className="grid grid-cols-2 gap-1 rounded-full border border-border/70 p-1"
      >
        {(["amount", "items"] as const).map((option) => (
          <Button
            key={option}
            type="button"
            variant={mode === option ? "default" : "ghost"}
            className="h-11 pointer-fine:sm:h-10"
            aria-pressed={mode === option}
            disabled={mutation.isPending}
            onClick={() => {
              setMode(option);
              resetApproval();
            }}
          >
            {t(option === "amount" ? "modeAmount" : "modeItems")}
          </Button>
        ))}
      </div>

      {itemsMode ? (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">{t("itemsTitle")}</h3>
          {linesQuery.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : linesQuery.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {t("errors.generic")}
            </p>
          ) : (
            <RefundItemsPicker
              lines={linesQuery.data?.items ?? []}
              quantities={quantities}
              waste={waste}
              disabled={fieldsDisabled}
              onQuantity={(id, quantity) => {
                setQuantities((current) => ({ ...current, [id]: quantity }));
                resetApproval();
              }}
              onWaste={(id, value) =>
                setWaste((current) => ({ ...current, [id]: value }))
              }
            />
          )}
          <div
            role="status"
            className="rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-sm"
          >
            {selection.length === 0 ? (
              <p className="text-muted-foreground">{t("itemsPick")}</p>
            ) : previewQuery.isError ? (
              <p className="text-destructive">{t("itemsPreviewError")}</p>
            ) : preview ? (
              <>
                <p className="text-base font-semibold tabular-nums">
                  {t("itemsTotal")}: {formatMoney(preview.total)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("itemsTotalDetail", {
                    consumption: formatMoney(preview.consumptionAmount),
                    tip: formatMoney(preview.tipAmount),
                  })}
                </p>
              </>
            ) : (
              <Spinner />
            )}
          </div>
        </section>
      ) : (
        <FieldGroup>
          <FieldLabel htmlFor="refund-amount">{t("amountLabel")}</FieldLabel>
          <div className="flex gap-2">
            <TextInput
              id="refund-amount"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={amount}
              disabled={fieldsDisabled}
              aria-invalid={amountError}
              aria-describedby="refund-amount-hint"
              onChange={(event) => {
                setAmount(event.target.value.replace(/\D/g, "").slice(0, 10));
                resetApproval();
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="h-11 shrink-0 rounded-xl pointer-fine:sm:h-9"
              disabled={fieldsDisabled || maxAmount <= 0}
              onClick={() => {
                setAmount(String(maxAmount));
                resetApproval();
              }}
            >
              {t("fillMaxShort")}
            </Button>
          </div>
          <FieldHint
            id="refund-amount-hint"
            className={amountError ? "text-destructive" : undefined}
          >
            {amountError
              ? t("amountError", { max: formatMoney(maxAmount) })
              : fullLabel}
          </FieldHint>
        </FieldGroup>
      )}

      {dailyLimit && !approval ? (
        <p
          className={cn(
            "text-xs",
            overDailyLimit
              ? "rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm"
              : "text-muted-foreground",
          )}
          aria-live="polite"
        >
          {Number(dailyLimit.limit) === 0
            ? t("dailyLimitAlways")
            : overDailyLimit
              ? t("dailyLimitExceeded", {
                  remaining: formatMoney(dailyLimit.remaining),
                })
              : t("dailyLimitRemaining", {
                  remaining: formatMoney(dailyLimit.remaining),
                  used: formatMoney(dailyLimit.used),
                  limit: formatMoney(dailyLimit.limit),
                })}
        </p>
      ) : null}

      <CheckboxRow
        className={cn(
          "py-3 sm:py-2.5",
          !tipAvailable && "cursor-not-allowed opacity-60",
        )}
      >
        <input
          type="checkbox"
          className="size-5 cursor-pointer sm:size-4"
          checked={tipOn}
          disabled={fieldsDisabled || !tipAvailable}
          onChange={(event) => {
            setTipChoice(event.target.checked);
            resetApproval();
          }}
        />
        <span>
          {t("refundTip")}
          <span className="block text-xs text-muted-foreground">
            {tipAvailable
              ? t("refundTipHint", { tip: formatMoney(refundable.tip) })
              : t("refundTipNone")}
          </span>
        </span>
      </CheckboxRow>

      <FieldGroup>
        <FieldLabel htmlFor="refund-reason">{t("reasonLabel")}</FieldLabel>
        <SelectInput
          id="refund-reason"
          value={reasonCode}
          disabled={fieldsDisabled}
          onChange={(event) =>
            setReasonCode(event.target.value as RefundReasonCode | "")
          }
        >
          <option value="" disabled>
            {t("reasonPlaceholder")}
          </option>
          {REFUND_REASON_CODES.map((code) => (
            <option key={code} value={code}>
              {t(`reasons.${code}`)}
            </option>
          ))}
        </SelectInput>
      </FieldGroup>

      <FieldGroup>
        <FieldLabel htmlFor="refund-reason-text">{t("detailLabel")}</FieldLabel>
        <TextInput
          id="refund-reason-text"
          value={reasonText}
          maxLength={REFUND_REASON_MAX_LENGTH}
          disabled={fieldsDisabled}
          autoComplete="off"
          aria-invalid={reasonText !== "" && !reasonValid}
          aria-describedby="refund-reason-hint"
          onChange={(event) => setReasonText(event.target.value)}
        />
        <FieldHint
          id="refund-reason-hint"
          className={
            reasonText !== "" && !reasonValid ? "text-destructive" : undefined
          }
        >
          {t("detailHint", { min: REFUND_REASON_MIN_LENGTH })}
        </FieldHint>
      </FieldGroup>

      {approval ? (
        <fieldset className="space-y-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
          <legend className="px-1 text-sm font-semibold">
            {t("approvalTitle")}
          </legend>
          <p className="text-sm">
            {Number(approval.limit) === 0
              ? t("approvalAlwaysDescription")
              : t("approvalDescription", {
                  limit: formatMoney(approval.limit),
                  dayRefunded: formatMoney(approval.dayRefunded),
                  requiredTotal: formatMoney(approval.requiredTotal),
                })}
          </p>
          {approval.approvers.length === 0 ? (
            <p className="text-sm text-destructive">
              {t("approvalNoApprovers")}
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldGroup>
                <FieldLabel htmlFor="refund-approver">
                  {t("approverLabel")}
                </FieldLabel>
                <SelectInput
                  id="refund-approver"
                  value={approverId}
                  disabled={mutation.isPending}
                  onChange={(event) => setApproverId(event.target.value)}
                >
                  <option value="" disabled>
                    {t("approverPlaceholder")}
                  </option>
                  {approval.approvers.map((approver) => (
                    <option
                      key={approver.staffUserId}
                      value={approver.staffUserId}
                    >
                      {approver.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldGroup>
              <FieldGroup>
                <FieldLabel htmlFor="refund-pin">{t("pinLabel")}</FieldLabel>
                <TextInput
                  id="refund-pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  value={pin}
                  disabled={mutation.isPending}
                  onChange={(event) => {
                    approvalFeedback.clearInvalid();
                    setPin(event.target.value.replace(/\D/g, "").slice(0, 6));
                  }}
                />
              </FieldGroup>
            </div>
          )}
          <ApprovalPinAlert feedback={approvalFeedback} />
        </fieldset>
      ) : null}

      {method === "CASH_MANUAL" &&
      (itemsMode
        ? previewTotal !== null && previewTotal > 0
        : amountValue !== null && !amountError) ? (
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Banknote className="size-4 shrink-0" aria-hidden="true" />
          {t("cashToHandOver", {
            amount: formatMoney(itemsMode ? previewTotal! : amountValue!),
          })}
        </p>
      ) : null}

      {error ? (
        <InlineAlert role="alert" className="flex items-start gap-2 rounded-xl px-3 py-2 text-sm">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </InlineAlert>
      ) : null}

      {state.refunds.some((item) => item.method === "GATEWAY") ? (
        <section className="space-y-2" aria-label={t("historyTitle")}>
          <h3 className="text-sm font-semibold">{t("historyTitle")}</h3>
          {state.refunds
            .filter((item) => item.method === "GATEWAY")
            .map((item) => (
              <div
                key={item.refundId}
                className="space-y-1 rounded-xl border border-border/70 p-3 text-sm"
              >
                <p className="font-medium tabular-nums">
                  {formatMoney(item.amount)}
                </p>
                <RefundStatusPanel
                  token={token}
                  refund={item}
                  canManage={canManage}
                  onSettled={(next) => {
                    setResult(next);
                    void stateQuery.refetch();
                  }}
                />
              </div>
            ))}
        </section>
      ) : null}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={mutation.isPending}
          onClick={onClose}
        >
          {t("cancel")}
        </Button>
        <Button
          type="submit"
          title={viewAsLock.title}
          className="h-11"
          disabled={!canSubmit || mutation.isPending || viewAsLock.locked}
        >
          {mutation.isPending ? <Spinner /> : null}
          {mutation.isPending
            ? t("confirming")
            : method === "MANUAL_EXTERNAL"
              ? t("confirmExternal")
              : t("confirm")}
        </Button>
      </DialogFooter>
    </form>
  );
}
