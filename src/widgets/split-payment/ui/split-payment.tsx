"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Ban,
  CheckCircle2,
  HandCoins,
  Lock,
  QrCode,
  SearchX,
  WifiOff,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { CardPaymentBrick } from "@/features/mercado-pago-checkout/ui/card-payment-brick";
import { useCardCheckoutPayment } from "@/features/mercado-pago-checkout/model/use-card-checkout-payment";
import { PaymentMethodOptions } from "@/features/payment-method-picker/ui/payment-method-options";
import { qrApi } from "@/shared/api/qr-api";
import { getApiErrorCode } from "@/shared/lib/api-error-code";
import { formatAppDateTime, formatMoney } from "@/shared/lib/format";
import { useIdempotencyAttempt } from "@/shared/lib/use-idempotency-attempt";
import { getPaymentProviderLabelKey } from "@/shared/lib/payment-provider-label";
import { PaymentProviderLogo } from "@/shared/ui/payment-provider-logo";
import { isTransientApiError } from "@/shared/lib/transient-api-error";
import { resolveTipConfig } from "@/shared/lib/tip-config";
import type { BillSplitParticipantDetail } from "@/shared/types/billing";
import { setPaymentRedirectReturnPath } from "@/shared/lib/payment-redirect-return-path";
import { submitRedirectPaymentForm } from "@/shared/lib/redirect-payment-form";
import { useClientReady } from "@/shared/lib/use-client-ready";
import type {
  CardCheckoutFields,
  PaymentGatewayProvider,
  QrPaymentConfigOption,
} from "@/shared/types/payments";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { FieldGroup, FieldLabel, TextInput } from "@/shared/ui/form-controls";
import { cn } from "@/lib/utils";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { ApiError } from "@/shared/api/http-client";
import { apiErrorMessage } from "@/shared/lib/api-error-message";

const OPEN_BILL_STATUSES = ["OPEN", "PARTIALLY_PAID"];
const POLL_INTERVAL = 15_000;

type SplitPaymentProps = {
  participantToken?: string;
};

type ParticipantView = "paid" | "cancelled" | "closed" | "payable";

function getParticipantView(participant: BillSplitParticipantDetail): ParticipantView {
  const remaining =
    participant.payableAmount !== undefined
      ? Number(participant.payableAmount)
      : Number(participant.allocatedAmount) - Number(participant.paidAmount);

  if (participant.status === "PAID") {
    return "paid";
  }

  if (participant.status === "CANCELLED" || participant.outOfSync) {
    return "cancelled";
  }

  if (remaining <= 0) {
    return "paid";
  }

  if (
    participant.billStatus &&
    !OPEN_BILL_STATUSES.includes(participant.billStatus)
  ) {
    return "closed";
  }

  return "payable";
}

function StatusScreen({
  icon,
  title,
  description,
  action,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-dvh flex-col px-6 pt-5 text-foreground">
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3">
        <LocaleSwitcher />
        <ThemeToggle />
      </div>
      <div className="flex flex-1 items-center justify-center pb-16">
        <div className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            {icon}
          </div>
          <h1 className="font-heading text-2xl font-bold">{title}</h1>
          <p className="text-sm leading-6 text-muted-foreground">{description}</p>
          {children}
          {action}
        </div>
      </div>
    </main>
  );
}

function SplitContext({
  participant,
  className,
}: {
  participant: BillSplitParticipantDetail;
  className?: string;
}) {
  const t = useTranslations("SplitPayment");
  const place = [
    participant.restaurantName,
    participant.branchName,
    participant.tableLabel
      ? t("context_table", { table: participant.tableLabel })
      : null,
  ].filter(Boolean);
  const groupPaid = Number(participant.groupPaidAmount ?? 0);

  if (place.length === 0 && !participant.billTotal) {
    return null;
  }

  return (
    <div className={cn("space-y-0.5 text-sm text-muted-foreground", className)}>
      {place.length > 0 ? (
        <p className="break-words font-medium text-foreground">
          {place.join(" · ")}
        </p>
      ) : null}
      {participant.billTotal ? (
        <p>
          {t("context_billTotal", {
            total: formatMoney(participant.billTotal, participant.currency),
          })}
          {groupPaid > 0
            ? ` · ${t("context_groupPaid", {
                amount: formatMoney(groupPaid, participant.currency),
              })}`
            : ""}
        </p>
      ) : null}
    </div>
  );
}

export function SplitPayment({ participantToken }: SplitPaymentProps) {
  const t = useTranslations("SplitPayment");
  const tq = useTranslations("QrPage");
  const locale = useLocale();
  const isClientReady = useClientReady();
  const [tipChoice, setTipChoice] = useState<number | null>(null);
  const [customTip, setCustomTip] = useState("");
  const [useCustomTip, setUseCustomTip] = useState(false);
  const [brickInstanceKey, setBrickInstanceKey] = useState(0);
  const [brickFailed, setBrickFailed] = useState(false);
  const [unverified, setUnverified] = useState(false);
  const getIdempotencyKey = useIdempotencyAttempt();
  const [chosenProvider, setChosenProvider] =
    useState<PaymentGatewayProvider | null>(null);

  const participantQuery = useQuery({
    queryKey: ["split-participant", participantToken],
    queryFn: () => qrApi.getBillSplitParticipant(participantToken as string),
    enabled: Boolean(participantToken) && isClientReady,
    retry: (failureCount, error) =>
      isTransientApiError(error) && failureCount < 2,
    refetchInterval: (query) =>
      query.state.data && getParticipantView(query.state.data) === "payable"
        ? POLL_INTERVAL
        : false,
  });

  const participant = participantQuery.data;
  const remaining = participant
    ? participant.payableAmount !== undefined
      ? Number(participant.payableAmount)
      : Number(participant.allocatedAmount) - Number(participant.paidAmount)
    : 0;
  const tipConfig = resolveTipConfig(participant);
  const tipPercentage = tipChoice ?? tipConfig.defaultPercent;
  const tipAmount = useCustomTip
    ? Math.max(0, Math.floor(Number(customTip) || 0))
    : Math.round((remaining * tipPercentage) / 100);
  const totalDue = remaining + tipAmount;
  const options = participant?.options ?? [];
  const activeOption: QrPaymentConfigOption | null = chosenProvider
    ? (options.find((option) => option.provider === chosenProvider) ?? null)
    : options.length === 1
      ? options[0]
      : null;

  const submittedPaidAmountRef = useRef(0);

  const describePayError = (error: unknown) => {
    const code = getApiErrorCode(error);

    if (code === "SPLIT_OUT_OF_SYNC") {
      return t("payOutOfSyncToast");
    }

    if (code === "PAYMENT_IN_PROGRESS") {
      return t("payInProgressToast");
    }

    if (code === "TIP_TOO_HIGH") {
      return t("payTipTooHighToast");
    }

    if (code === "PARTICIPANT_NOT_PAYABLE") {
      return apiErrorMessage(error, t("payErrorToast"));
    }

    if (code === "PAYMENT_REJECTED") {
      return t("payDeclinedToast");
    }

    if (
      error instanceof ApiError &&
      error.status === 409 &&
      !code &&
      options.length === 0
    ) {
      return t("payUnavailableToast");
    }

    return t("payErrorToast");
  };

  const startRedirect = useMutation({
    mutationFn: (provider: PaymentGatewayProvider) =>
      qrApi.startSplitParticipantRedirectPayment(participantToken as string, {
        provider,
        ...(tipAmount > 0 ? { tipAmount: String(tipAmount) } : {}),
      }),
    onSuccess: (response) => {
      setPaymentRedirectReturnPath(
        `/split?token=${encodeURIComponent(participantToken as string)}`
      );
      submitRedirectPaymentForm(
        response.redirectUrl,
        response.method,
        response.fields
      );
    },
    onError: (error) => {
      const code = getApiErrorCode(error);

      if (
        code === "SPLIT_OUT_OF_SYNC" ||
        code === "PAYMENT_IN_PROGRESS" ||
        code === "PARTICIPANT_NOT_PAYABLE"
      ) {
        toast.error(describePayError(error));
        void participantQuery.refetch();
        return;
      }

      if (error instanceof ApiError && error.status === 409) {
        void participantQuery.refetch();
        toast.error(tq("pay_redirectErrorToast"));
        return;
      }

      toast.error(
        apiErrorMessage(error, tq("pay_redirectErrorToast"))
      );
    },
  });

  const { phase: cardPhase, submitCheckout } = useCardCheckoutPayment({
    submit: (checkout, signal) =>
      qrApi
        .payBillSplitParticipant(
          participantToken as string,
          {
            ...(tipAmount > 0 ? { tipAmount: String(tipAmount) } : {}),
            ...checkout,
          },
          signal,
          getIdempotencyKey({ participantToken, tipAmount })
        )
        .then(() => undefined),
    pollStatus: async () => {
      const result = await participantQuery.refetch();

      if (
        result.data &&
        Number(result.data.paidAmount) > submittedPaidAmountRef.current
      ) {
        return "approved";
      }

      return "unresolved";
    },
    onApproved: () => {
      getIdempotencyKey.reset();
      toast.success(t("paySuccessToast"));
      void participantQuery.refetch();
    },
    onDeclined: (reason, _message, error) => {
      if (reason === "unverified") {
        setUnverified(true);
        return;
      }

      getIdempotencyKey.reset();
      setBrickInstanceKey((key) => key + 1);
      toast.error(error ? describePayError(error) : t("payDeclinedToast"));

      if (
        error instanceof ApiError &&
        (error.status === 409 || error.status === 0)
      ) {
        void participantQuery.refetch();
      }
    },
  });

  const isCardBusy = cardPhase !== "idle" || unverified;
  const isBusy = isCardBusy || startRedirect.isPending;

  const handleSelectOption = (option: QrPaymentConfigOption) => {
    setChosenProvider(option.provider);
  };

  const handleBrickSubmit = (checkout: CardCheckoutFields) => {
    if (participant) {
      submittedPaidAmountRef.current = Number(participant.paidAmount);
    }

    return submitCheckout(checkout);
  };

  if (!participantToken) {
    return (
      <StatusScreen
        icon={<QrCode className="size-7" />}
        title={t("noToken_title")}
        description={t("noToken_description")}
      />
    );
  }

  if (participantQuery.isPending) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto min-h-dvh w-full max-w-md px-5 pt-6 text-foreground">
        <Skeleton className="mt-6 h-9 w-56" />
        <Skeleton className="mt-6 h-40 w-full rounded-2xl" />
      </main>
    );
  }

  if (participantQuery.isError && !participant) {
    if (isTransientApiError(participantQuery.error)) {
      return (
        <StatusScreen
          icon={<WifiOff className="size-7" />}
          title={t("loadError_title")}
          description={t("loadError_description")}
          action={
            <Button
              type="button"
              variant="outline"
              className="mt-2 rounded-full"
              onClick={() => participantQuery.refetch()}
            >
              {tq("error_retry")}
            </Button>
          }
        />
      );
    }

    return (
      <StatusScreen
        icon={<SearchX className="size-7" />}
        title={t("error_title")}
        description={t("error_description")}
      />
    );
  }

  if (!participant) {
    return null;
  }

  const view = getParticipantView(participant);

  if (view === "paid") {
    return (
      <StatusScreen
        icon={<CheckCircle2 className="size-7" />}
        title={t("paid_title")}
        description={t("paid_description")}
      >
        {Number(participant.paidAmount) > 0 ? (
          <p className="font-heading text-2xl font-bold tabular-nums">
            {t("paid_amount", {
              amount: formatMoney(participant.paidAmount, participant.currency),
            })}
          </p>
        ) : null}
        {participant.paidAt || participant.receiptCode ? (
          <section
            aria-labelledby="split-receipt-title"
            className="w-full rounded-2xl border border-border/70 bg-card px-4 py-3 text-left"
          >
            <h2
              id="split-receipt-title"
              className="text-sm font-semibold text-foreground"
            >
              {t("receipt_title")}
            </h2>
            <dl className="mt-2 space-y-1.5 text-sm">
              {participant.paidAt ? (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted-foreground">
                    {t("receipt_paidAt")}
                  </dt>
                  <dd className="text-right font-medium tabular-nums text-foreground">
                    {formatAppDateTime(participant.paidAt, locale, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </dd>
                </div>
              ) : null}
              {Number(participant.tipAmount ?? 0) > 0 ? (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted-foreground">{t("tip")}</dt>
                  <dd className="font-medium tabular-nums text-foreground">
                    {formatMoney(participant.tipAmount ?? 0, participant.currency)}
                  </dd>
                </div>
              ) : null}
              {participant.receiptCode ? (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted-foreground">
                    {t("receipt_code")}
                  </dt>
                  <dd className="font-mono font-medium text-foreground">
                    {participant.receiptCode}
                  </dd>
                </div>
              ) : null}
              {participant.paymentReference ? (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted-foreground">
                    {t("receipt_reference")}
                  </dt>
                  <dd className="min-w-0 break-all text-right font-mono font-medium text-foreground">
                    {participant.paymentReference}
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>
        ) : null}
        <SplitContext participant={participant} />
      </StatusScreen>
    );
  }

  if (view === "cancelled") {
    return (
      <StatusScreen
        icon={<Ban className="size-7" />}
        title={t("cancelled_title")}
        description={t("cancelled_description")}
      />
    );
  }

  if (view === "closed") {
    return (
      <StatusScreen
        icon={<Lock className="size-7" />}
        title={t("closed_title")}
        description={t("closed_description")}
      >
        <SplitContext participant={participant} />
      </StatusScreen>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className="min-h-dvh text-foreground">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-5">
        <div className="flex items-center justify-between gap-3">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>

        <div className="mt-8 flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <HandCoins className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="break-words font-heading text-2xl font-bold text-foreground">
              {participant.displayName
                ? t("title", { name: participant.displayName })
                : t("titleUnnamed")}
            </h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {t("description")}
            </p>
          </div>
        </div>

        <SplitContext participant={participant} className="mt-4" />

        {participant.items && participant.items.length > 0 ? (
          <section
            aria-labelledby="split-items-title"
            className="mt-6 rounded-2xl border border-border/70 bg-card p-4"
          >
            <h2
              id="split-items-title"
              className="text-sm font-semibold text-foreground"
            >
              {t("items_title")}
            </h2>
            <ul className="mt-2 space-y-1 text-sm">
              {participant.items.map((item, index) => (
                <li
                  key={`${item.description}-${index}`}
                  className="flex items-baseline justify-between gap-3"
                >
                  <span className="min-w-0 break-words text-muted-foreground">
                    <span className="font-semibold tabular-nums text-foreground">
                      {item.quantity}×
                    </span>{" "}
                    {item.description}
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {formatMoney(item.amount, "CLP")}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <FieldGroup className="mt-8">
          <FieldLabel id="split-tip-label">{t("tipLabel")}</FieldLabel>
          <div role="group" aria-labelledby="split-tip-label" className="grid grid-cols-[repeat(auto-fit,minmax(5rem,1fr))] gap-2">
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
                  className={
                    selected
                      ? "cursor-pointer min-h-11 rounded-xl border border-primary bg-primary px-2 py-2.5 text-sm font-semibold text-primary-foreground transition-colors"
                      : "cursor-pointer min-h-11 rounded-xl border border-border/80 bg-background/60 px-2 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  }
                >
                  {percentage === 0 ? (
                    t("tipNone")
                  ) : (
                    <>
                      {percentage}%
                      <span className="block text-xs font-normal opacity-80">
                        {formatMoney(
                          Math.round((remaining * percentage) / 100),
                          participant.currency
                        )}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <FieldLabel
              htmlFor="split-custom-tip"
              className="shrink-0 text-xs font-medium text-muted-foreground"
            >
              {t("tipCustomLabel")}
            </FieldLabel>
            <TextInput
              id="split-custom-tip"
              inputMode="numeric"
              maxLength={7}
              pattern="[0-9]*"
              placeholder={t("tipCustomPlaceholder")}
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
            <dt className="text-muted-foreground">{t("yourShare")}</dt>
            <dd className="font-medium tabular-nums text-foreground">
              {formatMoney(remaining, "CLP")}
            </dd>
          </div>
          <div className="flex items-baseline justify-between">
            <dt className="text-muted-foreground">{t("tip")}</dt>
            <dd className="font-medium tabular-nums text-foreground">
              {formatMoney(tipAmount, "CLP")}
            </dd>
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <dt className="text-base font-medium text-foreground">{t("totalDue")}</dt>
            <dd className="font-heading text-2xl font-bold text-foreground">
              {formatMoney(totalDue, "CLP")}
            </dd>
          </div>
        </dl>

        {options.length > 0 ? (
          <div className="mt-6 space-y-3">
            {options.length > 1 ? (
              <>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {tq("pay_chooseMethodTitle")}
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                    {tq("pay_chooseMethodDescription")}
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
                    {t("cardTitle")}
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                    {t("cardDescription")}
                  </p>
                </div>

                {cardPhase === "verifying" ? (
                  <div className="flex items-center gap-2.5 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-3 text-sm text-foreground">
                    <Spinner className="size-4 shrink-0" />
                    <span>{t("verifyingDescription")}</span>
                  </div>
                ) : null}

                {unverified ? (
                  <InlineAlert
                    tone="warning"
                    role="status"
                    className="space-y-3 rounded-xl px-3.5 py-3 text-sm"
                  >
                    <p>{t("payVerifyUncertainToast")}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11"
                        disabled={participantQuery.isFetching}
                        onClick={() => void participantQuery.refetch()}
                      >
                        {participantQuery.isFetching ? <Spinner /> : null}
                        {t("payCheckStatus")}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11"
                        onClick={() => {
                          setUnverified(false);
                          setBrickInstanceKey((key) => key + 1);
                        }}
                      >
                        {t("payTryAnotherCard")}
                      </Button>
                    </div>
                  </InlineAlert>
                ) : null}

                {brickFailed ? (
                  <InlineAlert className="space-y-2 rounded-xl px-3.5 py-3 text-sm">
                    <p>{t("brickLoadErrorToast")}</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setBrickFailed(false);
                        setBrickInstanceKey((key) => key + 1);
                      }}
                    >
                      {t("brickRetry")}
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
                        toast.error(t("brickLoadErrorToast"));
                      }
                    }}
                    className={cn(
                      isCardBusy && "pointer-events-none opacity-60",
                    )}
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
                    {tq("pay_redirectTitle", {
                      provider: tq(
                        `pay_provider${getPaymentProviderLabelKey(activeOption.provider)}`
                      ),
                    })}
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                    {tq("pay_redirectDescription")}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {activeOption?.checkoutMode === "redirect" || options.length === 0 ? (
          <div className="sticky bottom-0 z-10 -mx-5 mt-auto border-t border-border/70 bg-background px-5 pt-3 pb-[max(1rem,var(--safe-bottom))]">
            {activeOption?.checkoutMode === "redirect" ? (
              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={startRedirect.isPending}
                onClick={() => startRedirect.mutate(activeOption.provider)}
              >
                {startRedirect.isPending ? <Spinner /> : null}
                {startRedirect.isPending
                  ? tq("pay_redirectPending")
                  : tq("pay_redirectSubmit", {
                      provider: tq(
                        `pay_provider${getPaymentProviderLabelKey(activeOption.provider)}`
                      ),
                    })}
              </Button>
            ) : null}
            {options.length === 0 ? (
              <InlineAlert tone="warning" className="rounded-xl px-3.5 py-3 text-sm">
                {t("payNoGateway")}
              </InlineAlert>
            ) : null}
          </div>
        ) : null}
      </div>
    </main>
  );
}
