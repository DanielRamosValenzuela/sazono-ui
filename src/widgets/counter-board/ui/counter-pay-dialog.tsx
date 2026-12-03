"use client";

import { useEffect, useRef, useState } from "react";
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
import { TerminalChargePanel } from "@/features/terminal-charge/ui/terminal-charge-panel";
import { cn } from "@/lib/utils";
import { cardTerminalsApi } from "@/shared/api/card-terminals-api";
import { paymentsApi } from "@/shared/api/payments-api";
import { getApiErrorCode, getApiErrorField } from "@/shared/lib/api-error-code";
import { formatMoney } from "@/shared/lib/format";
import { newIdempotencyKey } from "@/shared/lib/idempotency";
import { ApiError } from "@/shared/api/http-client";
import { useConfirm } from "@/shared/ui/confirm-dialog";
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

const TIP_PERCENTAGES = [0, 5, 10, 15];
const HIGH_TIP_PERCENT = 30;

function integerDigits(value: string) {
  return value
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, 9);
}

type CounterPayDialogProps = {
  accessToken: string;
  branchId: string;
  billId: string;
  ticketNumber: number;
  remainingAmount: string;
  onClose: () => void;
};

export function CounterPayDialog({
  accessToken,
  branchId,
  billId,
  ticketNumber,
  remainingAmount,
  onClose,
}: CounterPayDialogProps) {
  const t = useTranslations("CounterBoard");
  const tTip = useTranslations("ConfirmActions.qr.qr-tip-custom");
  const { confirm, dialog: confirmDialog } = useConfirm();
  const tMethods = useTranslations("Reports.methods");
  const queryClient = useQueryClient();
  const remaining = Math.round(Number(remainingAmount));
  const [amount, setAmount] = useState(String(remaining));
  const [tip, setTip] = useState("");
  const [method, setMethod] = useState<ManualPaymentMethod | "TERMINAL">(
    "CASH",
  );
  const [terminalStage, setTerminalStage] = useState(false);
  const [chargeInFlight, setChargeInFlight] = useState(false);
  const resumed = useRef(false);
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
  const canSubmit = amountError === null && tipError === null;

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
    onSuccess: async () => {
      keyRef.current = null;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["floor", "counter-sessions"],
        }),
        queryClient.invalidateQueries({ queryKey: ["billing"] }),
      ]);
      toast.success(t("paySuccess"));
      onClose();
    },
    onError: (error) => {
      const code = getApiErrorCode(error);

      if (code === "PAYMENT_IN_PROGRESS") {
        toast.error(t("payInProgress"));

        return;
      }

      const uncertain =
        error instanceof ApiError && (error.status === 0 || error.status >= 500);

      if (uncertain) {
        void queryClient.invalidateQueries({
          queryKey: ["floor", "counter-sessions"],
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
        toast.error(
          current === null
            ? t("payExceedsRemainingNoAmount")
            : t("payExceedsRemaining", { amount: formatMoney(current, "CLP") }),
        );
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

      toast.error(error instanceof Error ? error.message : t("payError"));
    },
  });

  const submitManualPayment = async () => {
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
          <DialogTitle>{t("payTitle", { ticket: ticketNumber })}</DialogTitle>
          <DialogDescription>{t("payDescription")}</DialogDescription>
        </DialogHeader>

        {terminalStage ? (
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
              onClose();
            }}
          />
        ) : (
          <>
            <FieldGroup>
              <FieldLabel htmlFor="counter-pay-amount">
                {t("payAmount")}
              </FieldLabel>
              <TextInput
                id="counter-pay-amount"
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
                  className="rounded-full"
                  onClick={() => setAmount(String(remaining))}
                >
                  {t("payFull")}
                </Button>
              ) : null}
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="counter-pay-method">
                {t("payMethod")}
              </FieldLabel>
              <SelectInput
                id="counter-pay-method"
                value={method}
                onChange={(event) =>
                  setMethod(
                    event.target.value as ManualPaymentMethod | "TERMINAL",
                  )
                }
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

            <FieldGroup>
              <FieldLabel htmlFor="counter-pay-tip">{t("payTip")}</FieldLabel>
              <TextInput
                id="counter-pay-tip"
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={tipError !== null}
                value={tip}
                onChange={(event) => setTip(integerDigits(event.target.value))}
              />
              <div className="flex flex-wrap gap-2">
                {TIP_PERCENTAGES.map((percentage) => {
                  const value =
                    percentage === 0
                      ? 0
                      : Math.round((amountNumber * percentage) / 100);
                  const selected = tipNumber === value;

                  return (
                    <button
                      key={percentage}
                      type="button"
                      disabled={amountError !== null}
                      onClick={() => setTip(value === 0 ? "" : String(value))}
                      className={cn(
                        "min-h-11 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border/80 bg-background/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {percentage === 0 ? t("payTipNone") : `${percentage}%`}
                    </button>
                  );
                })}
              </div>
              {tipError !== null ? (
                <FieldHint role="alert" className="text-destructive">
                  {t("payErrorTipExceeds")}
                </FieldHint>
              ) : null}
            </FieldGroup>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                className="rounded-full"
                onClick={onClose}
              >
                {t("payCancel")}
              </Button>
              <Button
                type="button"
                className="rounded-full"
                disabled={!canSubmit || payMutation.isPending}
                onClick={() =>
                  viaTerminal
                    ? setTerminalStage(true)
                    : void submitManualPayment()
                }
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
