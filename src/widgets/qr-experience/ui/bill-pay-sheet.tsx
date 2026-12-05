"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Receipt, SplitSquareHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { CardPaymentBrick } from "@/features/mercado-pago-checkout/ui/card-payment-brick";
import { useCardCheckoutPayment } from "@/features/mercado-pago-checkout/model/use-card-checkout-payment";
import { PaymentMethodOptions } from "@/features/payment-method-picker/ui/payment-method-options";
import { qrApi } from "@/shared/api/qr-api";
import { formatMoney } from "@/shared/lib/format";
import { useIdempotencyAttempt } from "@/shared/lib/use-idempotency-attempt";
import { getPaymentProviderLabelKey } from "@/shared/lib/payment-provider-label";
import { PaymentProviderLogo } from "@/shared/ui/payment-provider-logo";
import { setPaymentRedirectReturnPath } from "@/shared/lib/payment-redirect-return-path";
import { submitRedirectPaymentForm } from "@/shared/lib/redirect-payment-form";
import type { QrOrderResponse, PaymentBillSummary } from "@/shared/types/order";
import type {
  CardCheckoutFields,
  PaymentGatewayProvider,
  QrPaymentConfigOption,
} from "@/shared/types/payments";
import { FieldGroup, FieldLabel } from "@/shared/ui/form-controls";
import { TextInput } from "@/shared/ui/form-controls";
import { cn } from "@/lib/utils";
import { resolveTipConfig } from "@/shared/lib/tip-config";
import { BottomSheet } from "@/shared/ui/bottom-sheet";
import { usePayConfirm } from "../lib/use-pay-confirm";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { useQrPayErrorText } from "../lib/use-qr-pay-error-text";

type BillPaySheetProps = {
  qrToken: string;
  bill: PaymentBillSummary;
  orders: QrOrderResponse[];
  onClose: () => void;
  onPaid: () => void;
  onOpenSplit?: (mode: "equal" | "items" | "active") => void;
};

const SPLIT_MIN_BALANCE = 1000;

export function BillPaySheet({
  qrToken,
  bill,
  orders,
  onClose,
  onPaid,
  onOpenSplit,
}: BillPaySheetProps) {
  const t = useTranslations("QrPage");
  const describePayError = useQrPayErrorText();
  const getIdempotencyKey = useIdempotencyAttempt();
  const [tipChoice, setTipChoice] = useState<number | null>(null);
  const [customTip, setCustomTip] = useState("");
  const [useCustomTip, setUseCustomTip] = useState(false);
  const [brickInstanceKey, setBrickInstanceKey] = useState(0);
  const [brickFailed, setBrickFailed] = useState(false);
  const [chosenProvider, setChosenProvider] =
    useState<PaymentGatewayProvider | null>(null);

  const remainingAmount = Number(bill.remainingAmount);
  const paymentConfigQuery = useQuery({
    queryKey: ["qr-payment-config", qrToken],
    queryFn: () => qrApi.getPaymentConfig(qrToken),
    retry: 1,
  });

  const tipConfig = resolveTipConfig(paymentConfigQuery.data);
  const tipPercentage = tipChoice ?? tipConfig.defaultPercent;
  const tipAmount = useCustomTip
    ? Math.max(0, Math.floor(Number(customTip) || 0))
    : Math.round((remainingAmount * tipPercentage) / 100);
  const totalDue = remainingAmount + tipAmount;
  const payConfirm = usePayConfirm(remainingAmount, tipAmount, useCustomTip);

  const billableOrders = orders.filter((order) => order.status !== "CANCELLED");

  const submittedRemainingRef = useRef(remainingAmount);

  const options = paymentConfigQuery.data?.options ?? [];
  const noGateway = paymentConfigQuery.isSuccess && options.length === 0;
  const showPicker = options.length > 1;
  const activeOption: QrPaymentConfigOption | null = chosenProvider
    ? (options.find((option) => option.provider === chosenProvider) ?? null)
    : options.length === 1
      ? options[0]
      : null;

  const startRedirect = useMutation({
    mutationFn: (provider: PaymentGatewayProvider) =>
      qrApi.startBillRedirectPayment(qrToken, {
        provider,
        amount: bill.remainingAmount,
        ...(tipAmount > 0 ? { tipAmount: String(tipAmount) } : {}),
      }),
    onSuccess: (response) => {
      setPaymentRedirectReturnPath(`/qr?table=${encodeURIComponent(qrToken)}`);
      submitRedirectPaymentForm(
        response.redirectUrl,
        response.method,
        response.fields
      );
    },
    onError: (error) => {
      toast.error(describePayError(error));
    },
  });

  const { phase: cardPhase, submitCheckout } = useCardCheckoutPayment({
    submit: (checkout, signal) =>
      qrApi
        .payBill(
          qrToken,
          {
            amount: bill.remainingAmount,
            ...(tipAmount > 0 ? { tipAmount: String(tipAmount) } : {}),
            ...checkout,
          },
          signal,
          getIdempotencyKey({
            amount: bill.remainingAmount,
            tipAmount,
          })
        )
        .then(() => undefined),
    pollStatus: async () => {
      const latestBill = await qrApi.getBill(qrToken);

      if (
        !latestBill ||
        Number(latestBill.remainingAmount) < submittedRemainingRef.current
      ) {
        return "approved";
      }

      return "unresolved";
    },
    onApproved: () => {
      getIdempotencyKey.reset();
      toast.success(t("pay_successToast"));
      onPaid();
    },
    onDeclined: (reason, message) => {
      if (reason === "declined") {
        getIdempotencyKey.reset();
      }

      setBrickInstanceKey((key) => key + 1);
      toast.error(
        reason === "unverified"
          ? t("pay_verifyUncertainToast")
          : message || t("pay_declinedToast")
      );
    },
  });

  const isCardBusy = cardPhase !== "idle";
  const isBusy = isCardBusy || startRedirect.isPending;

  const startRedirectConfirmed = async (provider: PaymentGatewayProvider) => {
    if (await payConfirm.confirmTip()) {
      startRedirect.mutate(provider);
    }
  };

  const handleBrickSubmit = async (checkout: CardCheckoutFields) => {
    if (!(await payConfirm.confirmTip())) {
      throw new Error("tip-not-confirmed");
    }
    submittedRemainingRef.current = remainingAmount;
    return submitCheckout(checkout);
  };

  const handleSelectOption = (option: QrPaymentConfigOption) => {
    setChosenProvider(option.provider);
  };

  const footer = (
    <div className="space-y-2">
      {paymentConfigQuery.isPending ? (
        <Skeleton className="h-11 w-full rounded-xl" />
      ) : null}
      {paymentConfigQuery.isError ? (
        <InlineAlert className="space-y-2">
          <p>{t("pay_configError")}</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={paymentConfigQuery.isFetching}
            onClick={() => void paymentConfigQuery.refetch()}
          >
            {t("error_retry")}
          </Button>
        </InlineAlert>
      ) : null}
      {activeOption?.checkoutMode === "redirect" ? (
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={startRedirect.isPending || payConfirm.asking}
          onClick={() => void startRedirectConfirmed(activeOption.provider)}
        >
          {startRedirect.isPending ? <Spinner /> : null}
          {startRedirect.isPending
            ? t("pay_redirectPending")
            : t("pay_redirectSubmit", {
                provider: t(
                  `pay_provider${getPaymentProviderLabelKey(activeOption.provider)}`
                ),
              })}
        </Button>
      ) : null}
      <Button
        type="button"
        size="lg"
        variant="ghost"
        className="w-full"
        disabled={isBusy}
        onClick={onClose}
      >
        {t("pay_later")}
      </Button>
    </div>
  );

  return (
    <BottomSheet
      onClose={isBusy || payConfirm.asking ? () => undefined : onClose}
      footer={footer}
      labelledBy="qr-bill-title"
      showCloseButton={!isBusy}
    >
      <div className="flex items-start gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Receipt className="size-5" />
        </div>
        <div>
          <h2
            id="qr-bill-title"
            className="font-heading text-2xl font-bold text-foreground"
          >
            {t("bill_sheet_title")}
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {t("bill_sheet_description")}
          </p>
        </div>
      </div>

      <ul className="mt-5 max-h-48 space-y-1 overflow-y-auto border-y border-dashed border-border/70 py-3 text-sm">
        {billableOrders.flatMap((order) =>
          order.items.map((item) => (
            <li
              key={item.orderItemId}
              className="flex items-baseline justify-between gap-3"
            >
              <span className="min-w-0 truncate text-muted-foreground">
                <span className="font-semibold tabular-nums text-foreground">
                  {item.quantity}×
                </span>{" "}
                {item.name}
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                {formatMoney(item.totalPrice, "CLP")}
              </span>
            </li>
          ))
        )}
      </ul>

      <FieldGroup className="mt-5">
        <FieldLabel id="qr-bill-tip-label">{t("pay_tipLabel")}</FieldLabel>
        <div role="group" aria-labelledby="qr-bill-tip-label" className="grid grid-cols-[repeat(auto-fit,minmax(5rem,1fr))] gap-2">
          {tipConfig.presets.map((percentage) => {
            const selected = !useCustomTip && tipPercentage === percentage;

            return (
              <button
                key={percentage}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setUseCustomTip(false);
                  setTipChoice(percentage);
                }}
                className={cn(
                  "cursor-pointer min-h-11 rounded-xl border px-2 py-2.5 text-sm font-semibold transition-colors",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/80 bg-background/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {percentage === 0 ? t("pay_tipNone") : `${percentage}%`}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <FieldLabel
            htmlFor="qr-bill-custom-tip"
            className="shrink-0 text-xs font-medium text-muted-foreground"
          >
            {t("pay_tipCustomLabel")}
          </FieldLabel>
          <TextInput
            id="qr-bill-custom-tip"
            inputMode="numeric"
            maxLength={7}
            pattern="[0-9]*"
            placeholder={t("pay_tipCustomPlaceholder")}
            value={customTip}
            onChange={(event) => {
              const digitsOnly = event.target.value.replace(/[^0-9]/g, "");
              setCustomTip(digitsOnly);
              setUseCustomTip(digitsOnly !== "");
            }}
            className="h-10"
          />
        </div>
      </FieldGroup>

      <dl className="mt-6 space-y-2 border-t border-border/60 pt-4 text-sm">
        <div className="flex items-baseline justify-between">
          <dt className="text-muted-foreground">{t("bill_sheet_total")}</dt>
          <dd className="font-medium tabular-nums text-foreground">
            {formatMoney(remainingAmount, "CLP")}
          </dd>
        </div>
        <div className="flex items-baseline justify-between">
          <dt className="text-muted-foreground">{t("pay_tip")}</dt>
          <dd className="font-medium tabular-nums text-foreground">
            {formatMoney(tipAmount, "CLP")}
          </dd>
        </div>
        <div className="flex items-baseline justify-between pt-1">
          <dt className="text-base font-medium text-foreground">
            {t("pay_totalDue")}
          </dt>
          <dd className="font-heading text-2xl font-bold text-foreground">
            {formatMoney(totalDue, "CLP")}
          </dd>
        </div>
      </dl>

      {noGateway ? (
        <InlineAlert tone="warning" className="mt-6 rounded-xl px-3.5 py-3 text-sm">
          {t("pay_noGatewayBill")}
        </InlineAlert>
      ) : null}

      {onOpenSplit &&
      bill.splitBillEnabled === true &&
      options.length > 0 &&
      remainingAmount >= SPLIT_MIN_BALANCE ? (
        <div className="mt-6 space-y-3 rounded-2xl border border-border/70 bg-background/60 p-4">
          <p className="text-sm font-medium text-foreground">
            {t("split_entry_title")}
          </p>
          {bill.activeSplit ? (
            <>
              <InlineAlert tone="warning" className="rounded-xl px-3.5 py-3">
                {t("split_payAllWarning")}
              </InlineAlert>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full"
                disabled={isBusy}
                onClick={() => onOpenSplit("active")}
              >
                <SplitSquareHorizontal className="size-4" />
                {t("split_banner_cta")}
              </Button>
            </>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full"
                disabled={isBusy}
                onClick={() => onOpenSplit("equal")}
              >
                {t("split_entry_equal")}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full"
                disabled={isBusy}
                onClick={() => onOpenSplit("items")}
              >
                {t("split_entry_items")}
              </Button>
            </div>
          )}
        </div>
      ) : null}

      {options.length > 0 ? (
        <div className="mt-6 space-y-3">
          {showPicker ? (
            <>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {t("pay_chooseMethodTitle")}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  {t("pay_chooseMethodDescription")}
                </p>
              </div>
              <PaymentMethodOptions
                options={options}
                selectedProvider={activeOption?.provider ?? null}
                disabled={isBusy}
                onSelect={handleSelectOption}
              />
            </>
          ) : null}

          {activeOption?.checkoutMode === "embedded" ? (
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {t("pay_cardTitle")}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  {t("pay_cardDescription")}
                </p>
              </div>

              {cardPhase === "verifying" ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-3 text-sm text-foreground">
                  <Spinner className="size-4 shrink-0" />
                  <span>{t("pay_verifyingDescription")}</span>
                </div>
              ) : null}

              {brickFailed ? (
                <InlineAlert className="space-y-2 rounded-xl px-3.5 py-3 text-sm">
                  <p>{t("pay_brickLoadErrorToast")}</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setBrickFailed(false);
                      setBrickInstanceKey((key) => key + 1);
                    }}
                  >
                    {t("pay_brickRetry")}
                  </Button>
                </InlineAlert>
              ) : (
                <CardPaymentBrick
                  key={brickInstanceKey}
                  publicKey={activeOption.publicKey ?? ""}
                  amount={totalDue}
                  onSubmit={handleBrickSubmit}
                  onError={(error) => {
                    if (error.type === "critical") {
                      setBrickFailed(true);
                      toast.error(t("pay_brickLoadErrorToast"));
                    }
                  }}
                  className={cn(isCardBusy && "pointer-events-none opacity-60")}
                />
              )}
            </div>
          ) : null}

          {activeOption?.checkoutMode === "redirect" ? (
            <div className="space-y-2">
              <div>
                <PaymentProviderLogo
                  provider={activeOption.provider}
                  className="mb-2"
                />
                <p className="text-sm font-medium text-foreground">
                  {t("pay_redirectTitle", {
                    provider: t(
                      `pay_provider${getPaymentProviderLabelKey(activeOption.provider)}`
                    ),
                  })}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  {t("pay_redirectDescription")}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {payConfirm.dialog}
    </BottomSheet>
  );
}
