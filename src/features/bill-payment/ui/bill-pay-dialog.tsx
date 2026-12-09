"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { useCashGate } from "@/features/cash-gate/model/use-cash-gate";
import { TerminalChargePanel } from "@/features/terminal-charge/ui/terminal-charge-panel";
import { Link } from "@/i18n/navigation";
import { cardTerminalsApi } from "@/shared/api/card-terminals-api";
import { ApiError } from "@/shared/api/http-client";
import { paymentsApi } from "@/shared/api/payments-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { getApiErrorCode, getApiErrorField } from "@/shared/lib/api-error-code";
import { formatMoney } from "@/shared/lib/format";
import { newIdempotencyKey } from "@/shared/lib/idempotency";
import { invalidateBillSettled } from "@/shared/lib/query-invalidation";
import { DEFAULT_TIP_PRESETS } from "@/shared/lib/tip-config";
import type { PaymentResult } from "@/shared/types/order";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { BillPrintButtons } from "@/features/bill-print/ui/bill-print-buttons";
import { BillTaxDocuments } from "@/widgets/tax-invoicing/ui/bill-tax-documents";
import {
  MANUAL_PAYMENT_METHODS,
  type ManualPaymentMethod,
} from "@/shared/types/reports";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";

type BillPayDialogProps = {
  accessToken: string;
  branchId: string;
  billId: string;
  title: string;
  remainingAmount: string;
  tipPresets?: number[];
  tipDefaultPercent?: number;
  resumeCharge?: boolean;
  onClose: () => void;
};

const CASH_STEPS = [1_000, 5_000, 10_000, 20_000];
const HIGH_TIP_PERCENT = 30;

function integerDigits(value: string) {
  return value
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, 9);
}

function cashTenders(due: number) {
  const options = new Set<number>();
  for (const step of CASH_STEPS) {
    const rounded = Math.ceil(due / step) * step;
    if (rounded > due) {
      options.add(rounded);
    }
  }
  return Array.from(options).sort((left, right) => left - right).slice(0, 4);
}

function Chip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant={active ? "default" : "outline"}
      className="min-h-11 px-4"
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

export function BillPayDialog({
  accessToken,
  branchId,
  billId,
  title,
  remainingAmount,
  tipPresets = DEFAULT_TIP_PRESETS,
  tipDefaultPercent = 0,
  resumeCharge = false,
  onClose,
}: BillPayDialogProps) {
  const t = useTranslations("CounterBoard");
  const tTip = useTranslations("ConfirmActions.qr.qr-tip-custom");
  const tMethods = useTranslations("Reports.methods");
  const { confirm, dialog: confirmDialog } = useConfirm();
  const queryClient = useQueryClient();
  const remaining = Math.round(Number(remainingAmount));
  const [amount, setAmount] = useState(String(remaining));
  const [tip, setTip] = useState(() =>
    tipDefaultPercent > 0
      ? String(Math.round((remaining * tipDefaultPercent) / 100))
      : "",
  );
  const [received, setReceived] = useState("");
  const [method, setMethod] = useState<ManualPaymentMethod | "TERMINAL">(
    resumeCharge ? "TERMINAL" : "CASH",
  );
  const [terminalStage, setTerminalStage] = useState(resumeCharge);
  const [chargeInFlight, setChargeInFlight] = useState(false);
  const [paid, setPaid] = useState<{ remaining: number | null } | null>(null);
  const resumed = useRef(resumeCharge);
  const submittingRef = useRef(false);
  const keyRef = useRef<{ key: string; fingerprint: string } | null>(null);
  const activeChargeQuery = useQuery({
    queryKey: ["terminal-charges", "active-bill", branchId, billId],
    queryFn: () =>
      cardTerminalsApi.activeChargeForBill(accessToken, branchId, billId),
    staleTime: 0,
    gcTime: 0,
  });
  const hasActiveCharge = (activeChargeQuery.data?.length ?? 0) > 0;

  useEffect(() => {
    if (hasActiveCharge && !resumed.current) {
      resumed.current = true;
      setMethod("TERMINAL");
      setTerminalStage(true);
    }
  }, [hasActiveCharge]);

  const terminalsQuery = useQuery({
    queryKey: ["card-terminals", "active", branchId],
    queryFn: () => cardTerminalsApi.list(accessToken, branchId, true),
    staleTime: 60_000,
  });
  const terminals = terminalsQuery.data ?? [];
  const viaTerminal = method === "TERMINAL";
  const gate = useCashGate(branchId);
  const [serverCashCode, setServerCashCode] = useState<string | null>(null);
  const isCash = method === "CASH";
  const missingSession = gate.canOpen && gate.hasOpenSession === false;
  const cashBlock: "role" | "open" | null = !isCash
    ? null
    : gate.requireOpen && !gate.canOpen
      ? "role"
      : gate.requireOpen && missingSession
        ? "open"
        : serverCashCode === "CASH_SESSION_ROLE_CANNOT_OPEN"
          ? "role"
          : serverCashCode === "CASH_SESSION_REQUIRED"
            ? gate.canOpen
              ? "open"
              : "role"
            : null;
  const clientBlocked =
    isCash && gate.requireOpen && (!gate.canOpen || missingSession);
  const showNoCajaNote = isCash && !gate.requireOpen && missingSession;

  const amountNumber = Number(amount);
  const tipNumber = Number(tip || 0);
  const amountError =
    amount === "" || amountNumber <= 0
      ? "payErrorAmountRequired"
      : amountNumber > remaining
        ? "payErrorAmountExceeds"
        : null;
  const tipError =
    amountError === null && tipNumber > amountNumber
      ? "payErrorTipExceeds"
      : null;
  const amountValid = amountError === null;
  const tipValid = tipError === null;
  const due = (amountValid ? amountNumber : 0) + (tipValid ? tipNumber : 0);
  const receivedNumber = Number(received);
  const hasReceived = isCash && received !== "" && Number.isFinite(receivedNumber);
  const change = hasReceived ? receivedNumber - due : 0;
  const receivedShort = hasReceived && change < 0;
  const canSubmit = amountValid && tipValid && !receivedShort;

  const tenders = isCash && due > 0 ? cashTenders(due) : [];

  const idempotencyKeyFor = (fingerprint: string) => {
    if (keyRef.current?.fingerprint !== fingerprint) {
      keyRef.current = { key: newIdempotencyKey(), fingerprint };
    }

    return keyRef.current.key;
  };

  const payMutation = useMutation({
    mutationFn: () =>
      paymentsApi.payBill(
        accessToken,
        billId,
        {
          amount: String(amountNumber),
          paymentMethod: method as ManualPaymentMethod,
          ...(tipNumber > 0 ? { tipAmount: String(tipNumber) } : {}),
        },
        idempotencyKeyFor(`${amountNumber}|${tipNumber}|${method}`),
      ),
    onSettled: () => {
      submittingRef.current = false;
    },
    onSuccess: async (result: PaymentResult) => {
      keyRef.current = null;
      await invalidateBillSettled(queryClient);
      const left = Number(result?.bill?.remainingAmount);
      toast.success(t("paySuccess"));
      setPaid({ remaining: Number.isFinite(left) ? left : null });
    },
    onError: (error) => {
      const code = getApiErrorCode(error);

      if (
        code === "CASH_SESSION_REQUIRED" ||
        code === "CASH_SESSION_ROLE_CANNOT_OPEN"
      ) {
        keyRef.current = null;
        setServerCashCode(code);

        return;
      }

      if (code === "PAYMENT_IN_PROGRESS") {
        toast.error(t("payInProgress"));

        return;
      }

      const uncertain =
        error instanceof ApiError &&
        (error.status === 0 || error.status >= 500);

      if (uncertain) {
        void queryClient.invalidateQueries({
          queryKey: ["floor", "counter-sessions"],
        });
        void queryClient.invalidateQueries({
          queryKey: ["billing", "current-bill"],
        });
        void queryClient.invalidateQueries({
          queryKey: ["billing", "open-bills"],
        });
        toast.error(t("payUncertain"));

        return;
      }

      keyRef.current = null;

      if (code === "TIP_TOO_HIGH") {
        toast.error(t("payErrorTipExceeds"));

        return;
      }

      if (code === "PAYMENT_EXCEEDS_REMAINING") {
        const current = getApiErrorField(error, "remainingAmount");
        void queryClient.invalidateQueries({
          queryKey: ["floor", "counter-sessions"],
        });
        void queryClient.invalidateQueries({
          queryKey: ["billing", "current-bill"],
        });
        void queryClient.invalidateQueries({
          queryKey: ["billing", "open-bills"],
        });
        toast.error(
          current === null
            ? t("payExceedsRemainingNoAmount")
            : t("payExceedsRemaining", { amount: formatMoney(current, "CLP") }),
        );
        onClose();

        return;
      }

      if (code === "BILL_NOT_PAYABLE") {
        void queryClient.invalidateQueries({
          queryKey: ["floor", "counter-sessions"],
        });
        void queryClient.invalidateQueries({
          queryKey: ["billing", "current-bill"],
        });
        void queryClient.invalidateQueries({
          queryKey: ["billing", "open-bills"],
        });
        toast.error(apiErrorMessage(error, t("payError")));
        onClose();

        return;
      }

      if (code === "BILL_HAS_ACTIVE_CHARGE") {
        toast.error(t("payActiveCharge"));
        resumed.current = true;
        setMethod("TERMINAL");
        setTerminalStage(true);

        return;
      }

      toast.error(apiErrorMessage(error, t("payError")));
    },
  });

  const submitPayment = async () => {
    if (submittingRef.current) {
      return;
    }
    submittingRef.current = true;

    if (tipNumber * 100 > amountNumber * HIGH_TIP_PERCENT) {
      const ok = await confirm({
        title: tTip("title"),
        description: tTip("description"),
        confirmLabel: tTip("confirm"),
        tone: "warning",
        impact: tTip("impact", {
          tip: formatMoney(tipNumber, "CLP"),
          percent: Math.round((tipNumber * 100) / amountNumber),
          total: formatMoney(amountNumber + tipNumber, "CLP"),
        }),
      });

      if (ok === false) {
        submittingRef.current = false;

        return;
      }
    }

    if (viaTerminal) {
      submittingRef.current = false;
      setTerminalStage(true);

      return;
    }

    payMutation.mutate();
  };

  const closeUnlessCharging = () => {
    if (!chargeInFlight) {
      onClose();
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && closeUnlessCharging()}>
      <DialogContent showCloseButton={!chargeInFlight}>
        <DialogHeader>
          <DialogTitle>{paid ? t("payResultTitleGeneric") : title}</DialogTitle>
          <DialogDescription>
            {paid
              ? paid.remaining !== null && paid.remaining > 0
                ? t("payResultPartial", {
                    amount: formatMoney(paid.remaining, "CLP"),
                  })
                : t("payResultComplete")
              : t("payDescription")}
          </DialogDescription>
        </DialogHeader>

        {paid ? (
          <>
            <BillTaxDocuments
              token={accessToken}
              branchId={branchId}
              billId={billId}
              canRetry={false}
              awaitDocuments
            />
            <BillPrintButtons
              token={accessToken}
              branchId={branchId}
              billId={billId}
              status={
                paid.remaining !== null && paid.remaining > 0
                  ? "PARTIALLY_PAID"
                  : "PAID"
              }
              hasPayments
              show="receipt"
            />
            <DialogFooter>
              <Button type="button" onClick={onClose}>
                {t("payDone")}
              </Button>
            </DialogFooter>
          </>
        ) : terminalStage ? (
          <TerminalChargePanel
            accessToken={accessToken}
            branchId={branchId}
            billId={billId}
            amount={amountNumber}
            tip={tipNumber}
            terminals={terminals}
            onInFlightChange={setChargeInFlight}
            onBack={() => setTerminalStage(false)}
            onPaid={() => {
              toast.success(t("paySuccess"));
              setPaid({ remaining: null });
            }}
          />
        ) : (
          <>
            <FieldGroup>
              <FieldLabel htmlFor="bill-pay-amount">{t("payAmount")}</FieldLabel>
              <TextInput
                id="bill-pay-amount"
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={amountError !== null}
                value={amount}
                onChange={(event) =>
                  setAmount(integerDigits(event.target.value))
                }
              />
              {amountError !== null ? (
                <FieldHint role="alert" className="text-destructive">
                  {amountError === "payErrorAmountExceeds"
                    ? t("payErrorAmountExceeds", {
                        amount: formatMoney(remaining, "CLP"),
                      })
                    : t("payErrorAmountRequired")}
                </FieldHint>
              ) : null}
              <FieldHint>
                {t("payRemainingHint", {
                  amount: formatMoney(remainingAmount, "CLP"),
                })}
              </FieldHint>
              {amount !== String(remaining) ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAmount(String(remaining))}
                >
                  {t("payFull")}
                </Button>
              ) : null}
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="bill-pay-method">{t("payMethod")}</FieldLabel>
              <SelectInput
                id="bill-pay-method"
                value={method}
                onChange={(event) => {
                  setServerCashCode(null);
                  setMethod(
                    event.target.value as ManualPaymentMethod | "TERMINAL",
                  );
                }}
              >
                {MANUAL_PAYMENT_METHODS.map((key) => (
                  <option key={key} value={key}>
                    {tMethods(key)}
                  </option>
                ))}
                {terminals.length > 0 ? (
                  <option value="TERMINAL">{t("payViaTerminal")}</option>
                ) : null}
              </SelectInput>
            </FieldGroup>

            {cashBlock ? (
              <div
                role="alert"
                className="space-y-2 rounded-xl bg-amber-500/12 p-3 text-sm text-amber-800 dark:text-amber-200"
              >
                <p>
                  {cashBlock === "open"
                    ? t("payCajaRequired")
                    : t("payCashRoleBlocked")}
                </p>
                {cashBlock === "open" ? (
                  <Link
                    href="/staff/caja"
                    className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
                  >
                    {t("payOpenCaja")}
                  </Link>
                ) : null}
              </div>
            ) : showNoCajaNote ? (
              <div className="space-y-1 rounded-xl bg-amber-500/12 p-3 text-sm text-amber-800 dark:text-amber-200">
                <p>{t("payNoCajaNote")}</p>
                <Link
                  href="/staff/caja"
                  className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
                >
                  {t("payOpenCaja")}
                </Link>
              </div>
            ) : null}

            <FieldGroup>
              <div className="flex items-center gap-1">
                <FieldLabel htmlFor="bill-pay-tip">{t("payTip")}</FieldLabel>
                <LazyInfoTip label={t("infoGratuityLabel")}>
                  <p>{t("infoGratuityText")}</p>
                </LazyInfoTip>
              </div>
              <TextInput
                id="bill-pay-tip"
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={tipError !== null}
                value={tip}
                onChange={(event) => setTip(integerDigits(event.target.value))}
              />
              {amountValid ? (
                <div
                  role="group"
                  aria-label={t("payTipPresets")}
                  className="flex flex-wrap gap-2"
                >
                  {tipPresets.map((percent) => {
                    const value = Math.round((amountNumber * percent) / 100);
                    return (
                      <Chip
                        key={percent}
                        active={
                          percent === 0
                            ? tipNumber === 0
                            : tipNumber === value && value > 0
                        }
                        onClick={() => setTip(percent === 0 ? "" : String(value))}
                      >
                        {percent === 0 ? t("payTipNone") : `${percent}%`}
                      </Chip>
                    );
                  })}
                </div>
              ) : null}
              {tipError !== null ? (
                <FieldHint role="alert" className="text-destructive">
                  {t("payErrorTipExceeds")}
                </FieldHint>
              ) : null}
            </FieldGroup>

            {isCash ? (
              <FieldGroup>
                <FieldLabel htmlFor="bill-pay-received">
                  {t("payReceived")}
                </FieldLabel>
                <TextInput
                  id="bill-pay-received"
                  inputMode="numeric"
                  autoComplete="off"
                  value={received}
                  onChange={(event) =>
                    setReceived(integerDigits(event.target.value))
                  }
                />
                {tenders.length > 0 ? (
                  <div
                    role="group"
                    aria-label={t("payCashTenders")}
                    className="flex flex-wrap gap-2"
                  >
                    <Chip
                      active={receivedNumber === due && received !== ""}
                      onClick={() => setReceived(String(due))}
                    >
                      {t("payExact")}
                    </Chip>
                    {tenders.map((value) => (
                      <Chip
                        key={value}
                        active={receivedNumber === value}
                        onClick={() => setReceived(String(value))}
                      >
                        {formatMoney(value, "CLP")}
                      </Chip>
                    ))}
                  </div>
                ) : null}
                {hasReceived ? (
                  <p
                    role="status"
                    className={cn(
                      "text-lg font-semibold tabular-nums",
                      receivedShort ? "text-destructive" : "text-foreground",
                    )}
                  >
                    {receivedShort
                      ? t("payMissing", { amount: formatMoney(-change, "CLP") })
                      : t("payChange", { amount: formatMoney(change, "CLP") })}
                  </p>
                ) : null}
              </FieldGroup>
            ) : null}

            {due > 0 ? (
              <p className="text-sm font-semibold tabular-nums">
                {t("payTotalDue", { amount: formatMoney(due, "CLP") })}
              </p>
            ) : null}

            <BillPrintButtons
              token={accessToken}
              branchId={branchId}
              billId={billId}
              status="OPEN"
              hasPayments={false}
              show="preBill"
            />

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
              >
                {t("payCancel")}
              </Button>
              <Button
                type="button"
                disabled={!canSubmit || clientBlocked || payMutation.isPending}
                onClick={() => void submitPayment()}
              >
                {payMutation.isPending ? <Spinner /> : null}
                {payMutation.isPending
                  ? t("paySubmitting")
                  : viaTerminal
                    ? t("payContinueTerminal")
                    : t("paySubmit")}
              </Button>
            </DialogFooter>
          </>
        )}
        {confirmDialog}
      </DialogContent>
    </Dialog>
  );
}
