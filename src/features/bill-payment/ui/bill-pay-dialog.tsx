"use client";

import { useState, type ReactNode } from "react";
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
import { apiErrorMessage } from "@/shared/lib/api-error-message";

type BillPayDialogProps = {
  accessToken: string;
  branchId: string;
  billId: string;
  title: string;
  remainingAmount: string;
  onClose: () => void;
};

const TIP_PERCENTS = [5, 10, 15];
const CASH_STEPS = [1_000, 5_000, 10_000, 20_000];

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
      className="min-h-11 rounded-full px-4"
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
  onClose,
}: BillPayDialogProps) {
  const t = useTranslations("CounterBoard");
  const tMethods = useTranslations("Reports.methods");
  const queryClient = useQueryClient();
  const remaining = Math.round(Number(remainingAmount));
  const [amount, setAmount] = useState(String(remaining));
  const [tip, setTip] = useState("");
  const [received, setReceived] = useState("");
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
  const amountValid =
    Number.isFinite(amountNumber) &&
    amountNumber > 0 &&
    amountNumber <= remaining;
  const tipValid = Number.isFinite(tipNumber) && tipNumber >= 0;
  const due = (amountValid ? amountNumber : 0) + (tipValid ? tipNumber : 0);
  const receivedNumber = Number(received);
  const hasReceived = isCash && received !== "" && Number.isFinite(receivedNumber);
  const change = hasReceived ? receivedNumber - due : 0;
  const receivedShort = hasReceived && change < 0;
  const canSubmit = amountValid && tipValid && !receivedShort;

  const tenders = isCash && due > 0 ? cashTenders(due) : [];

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
        queryClient.invalidateQueries({ queryKey: ["floor", "tables"] }),
        queryClient.invalidateQueries({ queryKey: ["billing"] }),
        queryClient.invalidateQueries({
          queryKey: ["orders", "branch-ready-summary"],
        }),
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

      toast.error(apiErrorMessage(error, t("payError")));
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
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
              void Promise.all([
                queryClient.invalidateQueries({ queryKey: ["floor"] }),
                queryClient.invalidateQueries({ queryKey: ["billing"] }),
                queryClient.invalidateQueries({
                  queryKey: ["orders", "branch-ready-summary"],
                }),
              ]);
              toast.success(t("paySuccess"));
              onClose();
            }}
          />
        ) : (
          <>
            <FieldGroup>
              <FieldLabel htmlFor="bill-pay-amount">{t("payAmount")}</FieldLabel>
              <TextInput
                id="bill-pay-amount"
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
              <FieldLabel htmlFor="bill-pay-tip">{t("payTip")}</FieldLabel>
              <TextInput
                id="bill-pay-tip"
                type="number"
                inputMode="numeric"
                min={0}
                value={tip}
                onChange={(event) => setTip(event.target.value)}
              />
              {amountValid ? (
                <div
                  role="group"
                  aria-label={t("payTipPresets")}
                  className="flex flex-wrap gap-2"
                >
                  <Chip active={tipNumber === 0} onClick={() => setTip("")}>
                    {t("payTipNone")}
                  </Chip>
                  {TIP_PERCENTS.map((percent) => {
                    const value = Math.round((amountNumber * percent) / 100);
                    return (
                      <Chip
                        key={percent}
                        active={tipNumber === value && value > 0}
                        onClick={() => setTip(String(value))}
                      >
                        {percent}%
                      </Chip>
                    );
                  })}
                </div>
              ) : null}
            </FieldGroup>

            {isCash ? (
              <FieldGroup>
                <FieldLabel htmlFor="bill-pay-received">
                  {t("payReceived")}
                </FieldLabel>
                <TextInput
                  id="bill-pay-received"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={received}
                  onChange={(event) => setReceived(event.target.value)}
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
