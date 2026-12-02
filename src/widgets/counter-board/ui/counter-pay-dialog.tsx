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
import { TerminalChargePanel } from "@/features/terminal-charge/ui/terminal-charge-panel";
import { cardTerminalsApi } from "@/shared/api/card-terminals-api";
import { paymentsApi } from "@/shared/api/payments-api";
import { formatMoney } from "@/shared/lib/format";
import type { PaymentResult } from "@/shared/types/order";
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
import { BillTaxDocuments } from "@/widgets/tax-invoicing/ui/bill-tax-documents";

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
  const [paid, setPaid] = useState<{ remaining: number | null } | null>(null);
  const terminalsQuery = useQuery({
    queryKey: ["card-terminals", "active", branchId],
    queryFn: () => cardTerminalsApi.list(accessToken, branchId, true),
    staleTime: 60_000,
  });
  const terminals = terminalsQuery.data ?? [];
  const viaTerminal = method === "TERMINAL";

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
    onSuccess: async (result: PaymentResult) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["floor", "counter-sessions"],
        }),
        queryClient.invalidateQueries({ queryKey: ["billing"] }),
      ]);
      const left = Number(result?.bill?.remainingAmount);
      toast.success(t("paySuccess"));
      setPaid({ remaining: Number.isFinite(left) ? left : null });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : t("payError"));
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {paid
              ? t("payResultTitle", { ticket: ticketNumber })
              : t("payTitle", { ticket: ticketNumber })}
          </DialogTitle>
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
            <DialogFooter>
              <Button type="button" className="rounded-full" onClick={onClose}>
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
            onBack={() => setTerminalStage(false)}
            onPaid={() => {
              void queryClient.invalidateQueries({
                queryKey: ["floor", "counter-sessions"],
              });
              void queryClient.invalidateQueries({ queryKey: ["billing"] });
              toast.success(t("paySuccess"));
              setPaid({ remaining: null });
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
                disabled={!canSubmit || payMutation.isPending}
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
