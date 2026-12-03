"use client";

import { useState } from "react";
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
import { useCashGate } from "@/features/cash-gate/model/use-cash-gate";
import { TerminalChargePanel } from "@/features/terminal-charge/ui/terminal-charge-panel";
import { Link } from "@/i18n/navigation";
import { cardTerminalsApi } from "@/shared/api/card-terminals-api";
import { ApiError } from "@/shared/api/http-client";
import { paymentsApi } from "@/shared/api/payments-api";
import { formatMoney } from "@/shared/lib/format";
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
  const tMethods = useTranslations("Reports.methods");
  const queryClient = useQueryClient();
  const remaining = Math.round(Number(remainingAmount));
  const [amount, setAmount] = useState(String(remaining));
  const [tip, setTip] = useState("");
  const [method, setMethod] = useState<ManualPaymentMethod | "TERMINAL">(
    "CASH",
  );
  const [terminalStage, setTerminalStage] = useState(false);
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
  const canSubmit =
    Number.isFinite(amountNumber) &&
    amountNumber > 0 &&
    amountNumber <= remaining &&
    Number.isFinite(tipNumber) &&
    tipNumber >= 0;

  const payMutation = useMutation({
    mutationFn: () =>
      paymentsApi.payBill(accessToken, billId, {
        amount: String(amountNumber),
        paymentMethod: method as ManualPaymentMethod,
        ...(tipNumber > 0 ? { tipAmount: String(tipNumber) } : {}),
      }),
    onSuccess: async () => {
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
      const code =
        error instanceof ApiError &&
        error.details &&
        typeof error.details === "object" &&
        "code" in error.details
          ? String((error.details as { code: unknown }).code)
          : null;

      if (
        code === "CASH_SESSION_REQUIRED" ||
        code === "CASH_SESSION_ROLE_CANNOT_OPEN"
      ) {
        setServerCashCode(code);
        return;
      }

      toast.error(error instanceof Error ? error.message : t("payError"));
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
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
                type="number"
                inputMode="numeric"
                min={1}
                max={remaining}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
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
              <FieldLabel htmlFor="counter-pay-tip">{t("payTip")}</FieldLabel>
              <TextInput
                id="counter-pay-tip"
                type="number"
                inputMode="numeric"
                min={0}
                value={tip}
                onChange={(event) => setTip(event.target.value)}
              />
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
                disabled={!canSubmit || clientBlocked || payMutation.isPending}
                onClick={() =>
                  viaTerminal ? setTerminalStage(true) : payMutation.mutate()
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
      </DialogContent>
    </Dialog>
  );
}
