"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, CircleAlert, CreditCard, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ApprovalPinAlert } from "@/features/approval-pin/ui/approval-pin-alert";
import { useApprovalPinFeedback } from "@/features/approval-pin/model/use-approval-pin-feedback";
import { cardTerminalsApi } from "@/shared/api/card-terminals-api";
import { ApiError } from "@/shared/api/http-client";
import { formatMoney } from "@/shared/lib/format";
import type {
  CardTerminal,
  TerminalCharge,
  TerminalResolveApprover,
} from "@/shared/types/card-terminals";
import {
  FieldGroup,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useServerDetailText } from "@/shared/lib/server-detail-text";
import { getApiErrorCode } from "@/shared/lib/api-error-code";
import { newIdempotencyKey } from "@/shared/lib/idempotency";

type TerminalChargePanelProps = {
  accessToken: string;
  branchId: string;
  billId: string;
  amount: number;
  tip: number;
  terminals: CardTerminal[];
  onPaid: () => void;
  onBack: () => void;
  onInFlightChange?: (inFlight: boolean) => void;
};

const POLL_MS = 1500;
const PIN_PATTERN = /^\d{4,6}$/;
const APPROVAL_ERROR_CODES = [
  "TERMINAL_RESOLVE_PIN_INVALID",
  "TERMINAL_RESOLVE_PIN_LOCKED",
  "TERMINAL_RESOLVE_APPROVER_INVALID",
  "TERMINAL_RESOLVE_APPROVAL_BLOCKED",
];

const LOCAL_ERROR_CODES = [
  "TERMINAL_BUSY",
  "BILL_HAS_ACTIVE_CHARGE",
  "TERMINAL_CANCEL_REFUSED",
  "TERMINAL_UNREACHABLE",
  "IDEMPOTENCY_KEY_REUSED",
  "TERMINAL_CHARGE_NOT_UNKNOWN",
  ...APPROVAL_ERROR_CODES,
];

function useErrorText() {
  const t = useTranslations("CardTerminals.errors");

  return (error: unknown, fallback: string) => {
    const code = getApiErrorCode(error);

    if (code && LOCAL_ERROR_CODES.includes(code)) {
      return t(code);
    }

    return apiErrorMessage(error, fallback);
  };
}

export function TerminalChargePanel({
  accessToken,
  branchId,
  billId,
  amount,
  tip,
  terminals,
  onPaid,
  onBack,
  onInFlightChange,
}: TerminalChargePanelProps) {
  const t = useTranslations("CardTerminals.charge");
  const queryClient = useQueryClient();
  const describe = useErrorText();
  const [terminalId, setTerminalId] = useState(terminals[0]?.id ?? "");
  const [chosenId, setChargeId] = useState<string | null | undefined>(
    undefined,
  );
  const key = useRef(newIdempotencyKey());
  const notified = useRef(false);

  const resumeQuery = useQuery({
    queryKey: ["terminal-charges", "resume", branchId, billId],
    queryFn: () =>
      cardTerminalsApi.activeChargeForBill(accessToken, branchId, billId),
    staleTime: 0,
    gcTime: 0,
  });

  const chargeId =
    chosenId === undefined ? (resumeQuery.data?.[0]?.id ?? null) : chosenId;

  const chargeQuery = useQuery({
    queryKey: ["terminal-charges", "charge", branchId, chargeId],
    enabled: Boolean(chargeId),
    queryFn: () => cardTerminalsApi.getCharge(accessToken, branchId, chargeId!),
    refetchInterval: (query) =>
      query.state.data && !query.state.data.active ? false : POLL_MS,
  });
  const charge = chargeQuery.data ?? null;

  const startMutation = useMutation({
    mutationFn: () =>
      cardTerminalsApi.startCharge(
        accessToken,
        branchId,
        {
          billId,
          terminalId,
          amount: String(amount),
          ...(tip > 0 ? { tipAmount: String(tip) } : {}),
        },
        key.current,
      ),
    onSuccess: (created) => {
      queryClient.setQueryData(
        ["terminal-charges", "charge", branchId, created.id],
        created,
      );
      setChargeId(created.id);
    },
    onError: (error) => toast.error(describe(error, t("startError"))),
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      cardTerminalsApi.cancelCharge(accessToken, branchId, chargeId!),
    onSuccess: (next) => {
      queryClient.setQueryData(
        ["terminal-charges", "charge", branchId, next.id],
        next,
      );
    },
    onError: (error) => toast.error(describe(error, t("cancelError"))),
  });

  const inFlight =
    startMutation.isPending ||
    charge?.status === "PENDING" ||
    charge?.status === "SENT";

  useEffect(() => {
    onInFlightChange?.(inFlight);
  }, [inFlight, onInFlightChange]);

  useEffect(() => {
    return () => onInFlightChange?.(false);
  }, [onInFlightChange]);

  useEffect(() => {
    if (charge?.status === "APPROVED" && !notified.current) {
      notified.current = true;
      void queryClient.invalidateQueries({ queryKey: ["floor", "tables"] });
      void queryClient.invalidateQueries({
        queryKey: ["floor", "counter-sessions"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["floor", "current-session"],
      });
      void queryClient.invalidateQueries({ queryKey: ["billing"] });
    }
  }, [charge?.status, queryClient]);

  const retry = () => {
    key.current = newIdempotencyKey();
    notified.current = false;
    setChargeId(null);
  };

  if (resumeQuery.isLoading || (chargeId && chargeQuery.isPending)) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }

  if (!charge) {
    return (
      <div className="space-y-4">
        <FieldGroup>
          <FieldLabel htmlFor="terminal-select">{t("terminal")}</FieldLabel>
          <SelectInput
            id="terminal-select"
            value={terminalId}
            onChange={(event) => setTerminalId(event.target.value)}
          >
            {terminals.map((terminal) => (
              <option key={terminal.id} value={terminal.id}>
                {terminal.name}
              </option>
            ))}
          </SelectInput>
        </FieldGroup>
        <p className="text-sm text-muted-foreground">
          {t("willCharge", {
            amount: formatMoney(String(amount + tip), "CLP"),
          })}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            onClick={onBack}
          >
            {t("back")}
          </Button>
          <Button
            type="button"
            disabled={!terminalId || startMutation.isPending}
            onClick={() => startMutation.mutate()}
          >
            {startMutation.isPending ? <Spinner /> : <CreditCard />}
            {t("send")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ChargeStatus
      charge={charge}
      cancelling={cancelMutation.isPending}
      onCancel={() => cancelMutation.mutate()}
      onRetry={retry}
      onDone={onPaid}
      onBack={onBack}
      accessToken={accessToken}
      branchId={branchId}
      describe={describe}
    />
  );
}

type ChargeStatusProps = {
  charge: TerminalCharge;
  cancelling: boolean;
  onCancel: () => void;
  onRetry: () => void;
  onDone: () => void;
  onBack: () => void;
  accessToken: string;
  branchId: string;
  describe: (error: unknown, fallback: string) => string;
};

function useSecondsLeft(expiresAt: string | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(timer);
  }, []);

  return expiresAt
    ? Math.max(0, Math.round((new Date(expiresAt).getTime() - now) / 1000))
    : null;
}

function ChargeStatus({
  charge,
  cancelling,
  onCancel,
  onRetry,
  onDone,
  onBack,
  accessToken,
  branchId,
  describe,
}: ChargeStatusProps) {
  const t = useTranslations("CardTerminals.charge");
  const detail = useServerDetailText();
  const secondsLeft = useSecondsLeft(charge.expiresAt);
  const total = formatMoney(charge.totalAmount, "CLP");

  if (charge.status === "PENDING" || charge.status === "SENT") {
    return (
      <div className="space-y-4 text-center" role="status" aria-live="polite">
        <Spinner className="mx-auto size-8" />
        <p className="font-medium">
          {t("waiting", { terminal: charge.terminalName ?? "" })}
        </p>
        <p className="text-2xl font-bold">{total}</p>
        {secondsLeft !== null ? (
          <p className="text-xs text-muted-foreground">
            {t("timeLeft", { seconds: secondsLeft })}
          </p>
        ) : null}
        <Button
          type="button"
          variant="outline"
          disabled={cancelling}
          onClick={onCancel}
        >
          {cancelling ? <Spinner /> : null}
          {t("cancel")}
        </Button>
      </div>
    );
  }

  if (charge.status === "APPROVED") {
    const method =
      charge.paymentMethod === "DEBIT_CARD" ? t("debit") : t("credit");

    return (
      <div className="space-y-4 text-center" role="status">
        <CheckCircle2 className="mx-auto size-10 text-emerald-600" />
        <p className="font-medium">{t("approved")}</p>
        <p className="text-2xl font-bold">{total}</p>
        <p className="text-sm text-muted-foreground">
          {[
            charge.cardBrand,
            charge.cardLast4 ? `•••• ${charge.cardLast4}` : null,
            method,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {charge.manualResolution ? (
          <p className="text-xs text-muted-foreground">{t("manualNote")}</p>
        ) : null}
        <Button type="button" onClick={onDone}>
          {t("done")}
        </Button>
      </div>
    );
  }

  if (charge.status === "UNKNOWN") {
    return (
      <UnknownResolver
        charge={charge}
        accessToken={accessToken}
        branchId={branchId}
        describe={describe}
        onApproved={onDone}
      />
    );
  }

  return (
    <div className="space-y-4 text-center" role="alert">
      <XCircle className="mx-auto size-10 text-destructive" />
      <p className="font-medium">{t(`final.${charge.status}`)}</p>
      {detail(charge.failureReason) ? (
        <p className="text-sm text-muted-foreground">
          {detail(charge.failureReason)}
        </p>
      ) : null}
      <div className="flex flex-col-reverse justify-center gap-2 sm:flex-row">
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
        >
          {t("back")}
        </Button>
        <Button type="button" onClick={onRetry}>
          {t("retry")}
        </Button>
      </div>
    </div>
  );
}

type UnknownResolverProps = {
  charge: TerminalCharge;
  accessToken: string;
  branchId: string;
  describe: (error: unknown, fallback: string) => string;
  onApproved: () => void;
};

function UnknownResolver({
  charge,
  accessToken,
  branchId,
  describe,
}: UnknownResolverProps) {
  const t = useTranslations("CardTerminals.charge");
  const detail = useServerDetailText();
  const queryClient = useQueryClient();
  const [choice, setChoice] = useState<"APPROVED" | "NOT_CHARGED">(
    "NOT_CHARGED",
  );
  const [operation, setOperation] = useState("");
  const [method, setMethod] = useState<"CREDIT_CARD" | "DEBIT_CARD">(
    "CREDIT_CARD",
  );
  const [last4, setLast4] = useState("");
  const [approvers, setApprovers] = useState<TerminalResolveApprover[] | null>(
    null,
  );
  const [approverId, setApproverId] = useState("");
  const [pin, setPin] = useState("");
  const approvalFeedback = useApprovalPinFeedback(approverId);

  const resolveMutation = useMutation({
    mutationFn: () =>
      cardTerminalsApi.resolveCharge(accessToken, branchId, charge.id, {
        ...(choice === "NOT_CHARGED"
          ? { resolution: "NOT_CHARGED" as const }
          : {
              resolution: "APPROVED" as const,
              operationNumber: operation.trim(),
              paymentMethod: method,
              ...(last4.length === 4 ? { cardLast4: last4 } : {}),
            }),
        ...(approvers !== null
          ? { approverStaffUserId: approverId, approverPin: pin }
          : {}),
      }),
    onSuccess: (next) => {
      approvalFeedback.clear();
      queryClient.setQueryData(
        ["terminal-charges", "charge", branchId, next.id],
        next,
      );
      void queryClient.invalidateQueries({ queryKey: ["floor", "tables"] });
      void queryClient.invalidateQueries({
        queryKey: ["floor", "counter-sessions"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["floor", "current-session"],
      });
      void queryClient.invalidateQueries({ queryKey: ["billing"] });
    },
    onError: (error) => {
      const details =
        error instanceof ApiError &&
        error.details &&
        typeof error.details === "object"
          ? (error.details as { code?: unknown; approvers?: unknown })
          : null;

      if (details?.code === "TERMINAL_RESOLVE_NEEDS_APPROVAL") {
        const list = Array.isArray(details.approvers)
          ? (details.approvers as TerminalResolveApprover[])
          : [];
        setApprovers(list);
        setApproverId(list.length === 1 ? list[0].staffUserId : "");
        setPin("");
        return;
      }

      if (approvalFeedback.capture(error)) {
        setPin("");
        return;
      }

      if (
        typeof details?.code === "string" &&
        APPROVAL_ERROR_CODES.includes(details.code)
      ) {
        setPin("");
      }

      toast.error(describe(error, t("resolveError")));
    },
  });

  const approvalReady =
    approvers === null || (approverId !== "" && PIN_PATTERN.test(pin));
  const canSubmit =
    approvalReady &&
    !(approvers !== null && approvalFeedback.isLocked) &&
    (choice === "NOT_CHARGED" ||
      (operation.trim().length >= 4 && last4.length === 4));

  return (
    <div className="space-y-4" role="alert">
      <InlineAlert tone="warning" className="flex items-start gap-3 rounded-2xl p-3">
        <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-600" />
        <div className="space-y-1 text-sm">
          <p className="font-medium">{t("unknownTitle")}</p>
          <p className="text-muted-foreground">{t("unknownBody")}</p>
          {detail(charge.failureReason) ? (
            <p className="text-xs text-muted-foreground">
              {detail(charge.failureReason)}
            </p>
          ) : null}
        </div>
      </InlineAlert>

      <fieldset className="space-y-2">
        <legend className="sr-only">{t("resolveLegend")}</legend>
        {(["NOT_CHARGED", "APPROVED"] as const).map((value) => (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-border/70 p-3 text-sm"
          >
            <input
              type="radio"
              name="terminal-resolution"
              checked={choice === value}
              onChange={() => setChoice(value)}
            />
            {t(`resolve.${value}`)}
          </label>
        ))}
      </fieldset>

      {choice === "APPROVED" ? (
        <div className="space-y-3">
          <FieldGroup>
            <FieldLabel htmlFor="terminal-operation">
              {t("operation")}
            </FieldLabel>
            <TextInput
              id="terminal-operation"
              value={operation}
              maxLength={40}
              onChange={(event) => setOperation(event.target.value)}
            />
          </FieldGroup>
          <div className="grid grid-cols-2 gap-3">
            <FieldGroup>
              <FieldLabel htmlFor="terminal-method">{t("cardType")}</FieldLabel>
              <SelectInput
                id="terminal-method"
                value={method}
                onChange={(event) =>
                  setMethod(event.target.value as "CREDIT_CARD" | "DEBIT_CARD")
                }
              >
                <option value="CREDIT_CARD">{t("credit")}</option>
                <option value="DEBIT_CARD">{t("debit")}</option>
              </SelectInput>
            </FieldGroup>
            <FieldGroup>
              <FieldLabel htmlFor="terminal-last4">{t("last4")}</FieldLabel>
              <TextInput
                id="terminal-last4"
                inputMode="numeric"
                maxLength={4}
                value={last4}
                onChange={(event) =>
                  setLast4(event.target.value.replace(/\D/g, ""))
                }
              />
            </FieldGroup>
          </div>
        </div>
      ) : null}

      {approvers !== null ? (
        <fieldset className="space-y-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
          <legend className="px-1 text-sm font-semibold">
            {t("approvalTitle")}
          </legend>
          <p className="text-sm">{t("approvalDescription")}</p>
          {approvers.length === 0 ? (
            <p className="text-sm text-destructive">
              {t("approvalNoApprovers")}
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldGroup>
                <FieldLabel htmlFor="terminal-approver">
                  {t("approverLabel")}
                </FieldLabel>
                <SelectInput
                  id="terminal-approver"
                  value={approverId}
                  disabled={resolveMutation.isPending}
                  onChange={(event) => setApproverId(event.target.value)}
                >
                  <option value="" disabled>
                    {t("approverPlaceholder")}
                  </option>
                  {approvers.map((approver) => (
                    <option key={approver.staffUserId} value={approver.staffUserId}>
                      {approver.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldGroup>
              <FieldGroup>
                <FieldLabel htmlFor="terminal-pin">{t("pinLabel")}</FieldLabel>
                <TextInput
                  id="terminal-pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  value={pin}
                  disabled={resolveMutation.isPending}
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

      <Button
        type="button"
        className="w-full"
        disabled={!canSubmit || resolveMutation.isPending}
        onClick={() => resolveMutation.mutate()}
      >
        {resolveMutation.isPending ? <Spinner /> : null}
        {t("resolveSubmit")}
      </Button>
    </div>
  );
}
