"use client";

import { Suspense, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  CheckCircle2,
  CircleAlert,
  Clock3,
  CreditCard,
  PauseCircle,
  Star,
  Unlink,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import type { StatusTone } from "@/shared/lib/status-tone";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { paymentAccountsApi } from "@/shared/api/payment-accounts-api";
import type {
  ConnectTransbankAccountRequest,
  MercadoPagoAuthorizationUrlResponse,
  PaymentAccountStatusResponse,
  PaymentGatewayProvider,
  TransbankEnvironment,
} from "@/shared/types/payments";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { PaymentIntegrityCard } from "./payment-integrity-card";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";
import { formatAppDateTime } from "@/shared/lib/format";
import { safeMercadoPagoUrl } from "@/shared/lib/mercado-pago-url";
import { Card } from "@/components/ui/card";

const MERCADO_PAGO_QUERY_KEY = ["admin", "payment-accounts", "mercado-pago"];
const TRANSBANK_QUERY_KEY = ["admin", "payment-accounts", "transbank"];

type CardStatus = PaymentAccountStatusResponse["status"] | "NOT_CONNECTED";

function isActiveStatus(status: PaymentAccountStatusResponse["status"]): boolean {
  return status === "CONNECTED" || status === "PAUSED";
}

type PaymentsCallbackWatcherProps = {
  onStatus: (status: string) => void;
};

function PaymentsCallbackWatcher({ onStatus }: PaymentsCallbackWatcherProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const status = searchParams.get("status");
    if (!status) {
      return;
    }

    onStatus(status);
    router.replace(pathname);
  }, [searchParams, onStatus, router, pathname]);

  return null;
}

type PaymentStatusErrorProps = {
  title: string;
  onRetry: () => void;
};

function PaymentStatusError({ title, onRetry }: PaymentStatusErrorProps) {
  const t = useTranslations("AdminPayments");

  return (
    <Card variant="plain" as="section" className="p-6 sm:p-8">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p role="alert" className="mt-2 text-sm text-muted-foreground">
        {t("statusUnknown")}
      </p>
      <Button
        type="button"
        variant="outline"
        className="mt-4 rounded-full"
        onClick={onRetry}
      >
        {t("statusRetry")}
      </Button>
    </Card>
  );
}

export function PaymentsPanel() {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("AdminPayments");
  const tConfirm = useTranslations("ConfirmActions.admin");
  const queryClient = useQueryClient();
  const session = useAdminSession();
  const [pauseTarget, setPauseTarget] = useState<PaymentGatewayProvider | null>(
    null
  );
  const [disconnectTarget, setDisconnectTarget] =
    useState<PaymentGatewayProvider | null>(null);
  const [pendingAuthorization, setPendingAuthorization] =
    useState<MercadoPagoAuthorizationUrlResponse | null>(null);

  const mercadoPagoQuery = useQuery({
    queryKey: MERCADO_PAGO_QUERY_KEY,
    enabled: session.isClientReady && Boolean(session.accessToken),
    queryFn: () =>
      paymentAccountsApi.getMercadoPagoStatus(session.accessToken!),
  });

  const transbankQuery = useQuery({
    queryKey: TRANSBANK_QUERY_KEY,
    enabled: session.isClientReady && Boolean(session.accessToken),
    queryFn: () => paymentAccountsApi.getTransbankStatus(session.accessToken!),
  });

  const invalidateAccounts = () => {
    void queryClient.invalidateQueries({ queryKey: MERCADO_PAGO_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: TRANSBANK_QUERY_KEY });
  };

  const handleCallbackStatus = (status: string) => {
    if (status === "connected") {
      toast.success(t("callbackConnected"));
    } else if (status === "error") {
      toast.error(t("callbackError"));
    }

    invalidateAccounts();
  };

  const connectMercadoPagoMutation = useMutation({
    mutationFn: () =>
      paymentAccountsApi.getMercadoPagoAuthorizationUrl(
        session.accessToken!
      ),
    onSuccess: (response) => {
      setPendingAuthorization(response);
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("connectError")));
    },
  });

  const connectTransbankMutation = useMutation({
    mutationFn: (payload: ConnectTransbankAccountRequest) =>
      paymentAccountsApi.connectTransbank(session.accessToken!, payload),
    onSuccess: () => {
      invalidateAccounts();
      toast.success(t("connectTransbankSuccess"));
    },
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, t("connectTransbankError"))
      );
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: (provider: PaymentGatewayProvider) =>
      provider === "MERCADO_PAGO"
        ? paymentAccountsApi.disconnectMercadoPago(session.accessToken!)
        : paymentAccountsApi.disconnectTransbank(session.accessToken!),
    onSuccess: () => {
      setDisconnectTarget(null);
      invalidateAccounts();
      toast.success(t("disconnectSuccess"));
    },
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, t("disconnectError"))
      );
    },
  });

  const pauseMutation = useMutation({
    mutationFn: (provider: PaymentGatewayProvider) =>
      paymentAccountsApi.pauseAccount(session.accessToken!, provider),
    onSuccess: () => {
      setPauseTarget(null);
      invalidateAccounts();
      toast.success(t("pauseSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("pauseError")));
    },
  });

  const resumeMutation = useMutation({
    mutationFn: (provider: PaymentGatewayProvider) =>
      paymentAccountsApi.resumeAccount(session.accessToken!, provider),
    onSuccess: () => {
      invalidateAccounts();
      toast.success(t("resumeSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("resumeError")));
    },
  });

  const preferredMutation = useMutation({
    mutationFn: (provider: PaymentGatewayProvider) =>
      paymentAccountsApi.setPreferredAccount(session.accessToken!, provider),
    onSuccess: () => {
      invalidateAccounts();
    },
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, t("preferredError"))
      );
    },
  });

  const mercadoPagoAccount = mercadoPagoQuery.data ?? null;
  const transbankAccount = transbankQuery.data ?? null;

  const topPriority = [mercadoPagoAccount, transbankAccount].reduce(
    (max, account) =>
      account && isActiveStatus(account.status)
        ? Math.max(max, account.displayPriority)
        : max,
    Number.NEGATIVE_INFINITY
  );

  const isPreferred = (account: PaymentAccountStatusResponse | null) =>
    Boolean(
      account &&
        isActiveStatus(account.status) &&
        account.displayPriority === topPriority
    );

  const providerTitle = (provider: PaymentGatewayProvider) =>
    provider === "TRANSBANK" ? t("transbankTitle") : t("mercadoPagoTitle");

  const connectedCount = [mercadoPagoAccount, transbankAccount].filter(
    (account) => account?.status === "CONNECTED"
  ).length;

  const currentPreferred = (): PaymentGatewayProvider | null => {
    const mp = queryClient.getQueryData<PaymentAccountStatusResponse>(
      MERCADO_PAGO_QUERY_KEY
    );
    const tb = queryClient.getQueryData<PaymentAccountStatusResponse>(
      TRANSBANK_QUERY_KEY
    );
    const top = [mp, tb].reduce(
      (max, account) =>
        account && isActiveStatus(account.status)
          ? Math.max(max, account.displayPriority)
          : max,
      Number.NEGATIVE_INFINITY
    );
    const winners: PaymentGatewayProvider[] = [];
    if (mp && isActiveStatus(mp.status) && mp.displayPriority === top) {
      winners.push("MERCADO_PAGO");
    }
    if (tb && isActiveStatus(tb.status) && tb.displayPriority === top) {
      winners.push("TRANSBANK");
    }
    return winners.length === 1 ? winners[0] : null;
  };

  const handleSetPreferred = (provider: PaymentGatewayProvider) => {
    const previous = currentPreferred();
    preferredMutation.mutate(provider, {
      onSuccess: () => {
        if (!previous || previous === provider) {
          toast.success(t("preferredSuccess"));
          return;
        }
        toast(tConfirm("payments-set-preferred.title"), {
          description: tConfirm("payments-set-preferred.description", {
            from: providerTitle(previous),
            to: providerTitle(provider),
          }),
          duration: 6000,
          action: {
            label: tConfirm("payments-set-preferred.confirm"),
            onClick: () => {
              if (currentPreferred() !== provider) {
                return;
              }
              preferredMutation.mutate(previous, {
                onSuccess: () => toast.success(t("preferredSuccess")),
              });
            },
          },
        });
      },
    });
  };

  const disconnectLabel =
    disconnectTarget === "TRANSBANK"
      ? t("transbankTitle")
      : t("mercadoPagoTitle");

  return (
    <div className="space-y-8">
      <Suspense fallback={null}>
        <PaymentsCallbackWatcher onStatus={handleCallbackStatus} />
      </Suspense>

      <header>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {t("pageTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t("pageDescription")}
        </p>
      </header>

      {mercadoPagoQuery.isError || transbankQuery.isError ? (
        <InlineAlert className="rounded-2xl px-4 py-3 text-sm">
          {t("listError")}
        </InlineAlert>
      ) : null}

      {session.isRestaurantOwner ? null : (
        <InlineAlert tone="warning" className="rounded-2xl px-4 py-3 text-sm">
          {t("ownerOnlyNotice")}
        </InlineAlert>
      )}

      <div className="space-y-6">
        {mercadoPagoQuery.isLoading ? (
          <Skeleton className="h-56 w-full rounded-3xl" />
        ) : mercadoPagoQuery.isError ? (
          <PaymentStatusError
            title={t("mercadoPagoTitle")}
            onRetry={() => void mercadoPagoQuery.refetch()}
          />
        ) : (
          <PaymentProviderCard
            provider="MERCADO_PAGO"
            icon={CreditCard}
            title={t("mercadoPagoTitle")}
            description={t("mercadoPagoDescription")}
            account={mercadoPagoAccount}
            canManage={session.isRestaurantOwner}
            isPreferred={isPreferred(mercadoPagoAccount)}
            isPausing={
              pauseMutation.isPending &&
              pauseMutation.variables === "MERCADO_PAGO"
            }
            isResuming={
              resumeMutation.isPending &&
              resumeMutation.variables === "MERCADO_PAGO"
            }
            isSettingPreferred={
              preferredMutation.isPending &&
              preferredMutation.variables === "MERCADO_PAGO"
            }
            onPause={() => setPauseTarget("MERCADO_PAGO")}
            onResume={() => resumeMutation.mutate("MERCADO_PAGO")}
            onSetPreferred={() => handleSetPreferred("MERCADO_PAGO")}
            onRequestDisconnect={() => setDisconnectTarget("MERCADO_PAGO")}
            connectSlot={
              <Button
                type="button"
                title={viewAsLock.title}
                disabled={
                  connectMercadoPagoMutation.isPending || viewAsLock.locked
                }
                onClick={() => connectMercadoPagoMutation.mutate()}
              >
                {connectMercadoPagoMutation.isPending ? <Spinner /> : null}
                {connectMercadoPagoMutation.isPending
                  ? t("connecting")
                  : t("connectButton")}
              </Button>
            }
          />
        )}

        {transbankQuery.isLoading ? (
          <Skeleton className="h-56 w-full rounded-3xl" />
        ) : transbankQuery.isError ? (
          <PaymentStatusError
            title={t("transbankTitle")}
            onRetry={() => void transbankQuery.refetch()}
          />
        ) : (
          <PaymentProviderCard
            provider="TRANSBANK"
            icon={Building2}
            title={t("transbankTitle")}
            description={t("transbankDescription")}
            account={transbankAccount}
            canManage={session.isRestaurantOwner}
            isPreferred={isPreferred(transbankAccount)}
            isPausing={
              pauseMutation.isPending &&
              pauseMutation.variables === "TRANSBANK"
            }
            isResuming={
              resumeMutation.isPending &&
              resumeMutation.variables === "TRANSBANK"
            }
            isSettingPreferred={
              preferredMutation.isPending &&
              preferredMutation.variables === "TRANSBANK"
            }
            onPause={() => setPauseTarget("TRANSBANK")}
            onResume={() => resumeMutation.mutate("TRANSBANK")}
            onSetPreferred={() => handleSetPreferred("TRANSBANK")}
            onRequestDisconnect={() => setDisconnectTarget("TRANSBANK")}
            connectSlot={
              <TransbankConnectForm
                isSubmitting={connectTransbankMutation.isPending}
                onSubmit={(payload) =>
                  payload.environment === "production"
                    ? connectTransbankMutation.mutateAsync(payload)
                    : connectTransbankMutation.mutate(payload)
                }
              />
            }
          />
        )}
      </div>

      {session.isRestaurantAdmin ? (
        <PaymentIntegrityCard
          token={session.accessToken}
          enabled={session.isClientReady}
        />
      ) : null}

      <ConfirmDialog
        open={pauseTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPauseTarget(null);
          }
        }}
        tone="warning"
        title={tConfirm("payments-pause.title")}
        description={tConfirm("payments-pause.description")}
        confirmLabel={tConfirm("payments-pause.confirm")}
        isPending={pauseMutation.isPending}
        impact={
          <>
            <p>
              {tConfirm("payments-pause.impact", {
                provider: pauseTarget ? providerTitle(pauseTarget) : "",
              })}
            </p>
            {connectedCount <= 1 ? (
              <p className="mt-1 font-medium">
                {tConfirm("payments-pause.onlyActive")}
              </p>
            ) : null}
          </>
        }
        onConfirm={async () => {
          if (!pauseTarget) {
            return;
          }
          try {
            await pauseMutation.mutateAsync(pauseTarget);
          } catch {
            return;
          }
        }}
      />

      <Dialog
        open={pendingAuthorization !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPendingAuthorization(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <CreditCard className="size-5" />
              </div>
              <div className="space-y-2">
                <DialogTitle>{t("connectDialogTitle")}</DialogTitle>
                <DialogDescription>
                  {t("connectDialogDescription")}
                </DialogDescription>
                {pendingAuthorization?.environment === "sandbox" ? (
                  <InlineAlert tone="warning" className="rounded-xl p-3 text-sm">
                    {t("connectDialogSandboxHint")}
                  </InlineAlert>
                ) : null}
              </div>
            </div>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setPendingAuthorization(null)}
            >
              {t("connectDialogCancel")}
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!pendingAuthorization) {
                  return;
                }

                const href = safeMercadoPagoUrl(
                  pendingAuthorization.authorizationUrl
                );

                if (!href) {
                  setPendingAuthorization(null);
                  toast.error(t("connectUrlInvalid"));

                  return;
                }

                window.location.href = href;
              }}
            >
              {t("connectDialogContinue")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={disconnectTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDisconnectTarget(null);
          }
        }}
        tone="destructive"
        title={t("disconnectDialogTitle", { provider: disconnectLabel })}
        description={t("disconnectDialogDescription")}
        confirmLabel={t("disconnectDialogConfirm")}
        isPending={disconnectMutation.isPending}
        impact={
          <>
            <p>
              {tConfirm("payments-disconnect.impact", {
                provider: disconnectLabel,
              })}
            </p>
            {connectedCount <= 1 ? (
              <p className="mt-1 font-medium">
                {tConfirm("payments-disconnect.onlyConnected")}
              </p>
            ) : null}
          </>
        }
        onConfirm={async () => {
          if (!disconnectTarget) {
            return;
          }
          try {
            await disconnectMutation.mutateAsync(disconnectTarget);
          } catch {
            return;
          }
        }}
      />
    </div>
  );
}

type StatusMeta = {
  label: string;
  Icon: typeof CheckCircle2;
  tone: StatusTone;
};

function getStatusMeta(
  status: CardStatus,
  t: ReturnType<typeof useTranslations>
): StatusMeta {
  switch (status) {
    case "CONNECTED":
      return {
        label: t("statusConnected"),
        Icon: CheckCircle2,
        tone: "success",
      };
    case "PAUSED":
      return {
        label: t("statusPaused"),
        Icon: PauseCircle,
        tone: "warning",
      };
    case "PENDING":
      return {
        label: t("statusPending"),
        Icon: Clock3,
        tone: "warning",
      };
    case "ERROR":
      return {
        label: t("statusError"),
        Icon: CircleAlert,
        tone: "destructive",
      };
    case "DISCONNECTED":
      return {
        label: t("statusDisconnected"),
        Icon: CircleAlert,
        tone: "neutral",
      };
    default:
      return {
        label: t("statusNotConnected"),
        Icon: CircleAlert,
        tone: "neutral",
      };
  }
}

type PaymentProviderCardProps = {
  provider: PaymentGatewayProvider;
  icon: typeof CreditCard;
  title: string;
  description: string;
  account: PaymentAccountStatusResponse | null;
  canManage: boolean;
  isPreferred: boolean;
  isPausing: boolean;
  isResuming: boolean;
  isSettingPreferred: boolean;
  onPause: () => void;
  onResume: () => void;
  onSetPreferred: () => void;
  onRequestDisconnect: () => void;
  connectSlot: React.ReactNode;
};

function PaymentProviderCard({
  provider,
  icon: Icon,
  title,
  description,
  account,
  canManage,
  isPreferred,
  isPausing,
  isResuming,
  isSettingPreferred,
  onPause,
  onResume,
  onSetPreferred,
  onRequestDisconnect,
  connectSlot,
}: PaymentProviderCardProps) {
  const t = useTranslations("AdminPayments");
  const locale = useLocale();
  const status: CardStatus = account?.status ?? "NOT_CONNECTED";
  const isActive = account !== null && isActiveStatus(account.status);
  const statusMeta = getStatusMeta(status, t);

  return (
    <Card variant="plain" as="section" className="p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <Icon className="size-5" />
          </span>
          <div>
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isActive && isPreferred ? (
            <Badge className="border-transparent bg-primary/10 text-primary">
              <Star className="size-3.5" />
              {t("preferredBadge")}
            </Badge>
          ) : null}
          <Badge variant={statusMeta.tone}>
            <statusMeta.Icon className="size-3.5" />
            {statusMeta.label}
          </Badge>
          {isActive ? (
            <LazyInfoTip label={t("statusTipLabel")} side="bottom">
              {t("statusTip")}
            </LazyInfoTip>
          ) : null}
        </div>
      </div>

      {account?.status === "ERROR" && account.lastErrorMessage ? (
        <InlineAlert className="mt-4 rounded-2xl px-4 py-3 text-sm">
          {account.lastErrorMessage}
        </InlineAlert>
      ) : null}

      {isActive ? (
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {t("environmentLabel")}
              <LazyInfoTip
                label={t("environmentTipLabel")}
                className="-my-1 pointer-coarse:-my-3"
              >
                {t("environmentTip")}
              </LazyInfoTip>
            </dt>
            <dd className="mt-1 text-sm font-medium">
              {account?.environment === "production"
                ? t("environmentLive")
                : t("environmentSandbox")}
            </dd>
          </div>
          {account?.externalAccountId ? (
            <div>
              <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {t("accountIdLabel")}
              </dt>
              <dd className="mt-1 text-sm font-medium">
                {account.externalAccountId}
              </dd>
            </div>
          ) : null}
          {account?.childCommerceCode ? (
            <div>
              <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {t("childCommerceCodeLabel")}
              </dt>
              <dd className="mt-1 text-sm font-medium">
                {account.childCommerceCode}
              </dd>
            </div>
          ) : null}
          {account?.connectedAt ? (
            <div>
              <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {t("connectedAtLabel")}
              </dt>
              <dd className="mt-1 text-sm font-medium">
                {formatAppDateTime(account.connectedAt, locale, {
                  dateStyle: "short",
                  timeStyle: "medium",
                })}
              </dd>
            </div>
          ) : null}
        </dl>
      ) : (
        <p className="mt-6 max-w-xl text-sm leading-6 text-muted-foreground">
          {provider === "TRANSBANK"
            ? t("notConnectedHintTransbank")
            : t("notConnectedHint")}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {!canManage ? null : isActive ? (
          <>
            {account?.status === "CONNECTED" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 pointer-fine:min-h-0"
                disabled={isPausing}
                onClick={onPause}
              >
                {isPausing ? <Spinner /> : null}
                {isPausing ? t("pausing") : t("pauseButton")}
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 pointer-fine:min-h-0"
                disabled={isResuming}
                onClick={onResume}
              >
                {isResuming ? <Spinner /> : null}
                {isResuming ? t("resuming") : t("resumeButton")}
              </Button>
            )}

            {!isPreferred ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11 pointer-fine:min-h-0"
                disabled={isSettingPreferred}
                onClick={onSetPreferred}
              >
                {isSettingPreferred ? <Spinner /> : null}
                {isSettingPreferred
                  ? t("markingPreferred")
                  : t("preferredButton")}
              </Button>
            ) : null}

            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="min-h-11 pointer-fine:min-h-0"
              onClick={onRequestDisconnect}
            >
              <Unlink className="size-4" />
              {t("disconnectButton")}
            </Button>
          </>
        ) : (
          connectSlot
        )}
      </div>
    </Card>
  );
}

type TransbankConnectFormProps = {
  isSubmitting: boolean;
  onSubmit: (payload: ConnectTransbankAccountRequest) => void | Promise<unknown>;
};

function TransbankConnectForm({
  isSubmitting,
  onSubmit,
}: TransbankConnectFormProps) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("AdminPayments");
  const tConfirm = useTranslations("ConfirmActions.admin");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [childCommerceCode, setChildCommerceCode] = useState("");
  const [environment, setEnvironment] =
    useState<TransbankEnvironment>("integration");

  const isCodeValid = childCommerceCode.length === 12;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isCodeValid) {
      return;
    }

    if (environment === "production") {
      setConfirmOpen(true);
      return;
    }

    onSubmit({ childCommerceCode: childCommerceCode.trim(), environment });
  };

  return (
    <>
    <form
      onSubmit={handleSubmit}
      className="w-full space-y-4 rounded-2xl border border-border/70 bg-background/60 p-4"
    >
      <FieldGroup>
        <FieldLabel htmlFor="transbank-child-commerce-code">
          {t("childCommerceCodeLabel")}
        </FieldLabel>
        <TextInput
          id="transbank-child-commerce-code"
          value={childCommerceCode}
          onChange={(event) =>
            setChildCommerceCode(event.target.value.replace(/\D/g, "").slice(0, 12))
          }
          placeholder={t("childCommerceCodePlaceholder")}
          inputMode="numeric"
          maxLength={12}
          required
        />
        <FieldHint>{t("childCommerceCodeHint")}</FieldHint>
      </FieldGroup>

      <FieldGroup>
        <FieldLabel htmlFor="transbank-environment">
          {t("environmentFieldLabel")}
        </FieldLabel>
        <SelectInput
          id="transbank-environment"
          value={environment}
          onChange={(event) =>
            setEnvironment(event.target.value as TransbankEnvironment)
          }
        >
          <option value="integration">{t("environmentIntegration")}</option>
          <option value="production">{t("environmentProduction")}</option>
        </SelectInput>
      </FieldGroup>

      <Button
        type="submit"
        title={viewAsLock.title}
        disabled={isSubmitting || !isCodeValid || viewAsLock.locked}
      >
        {isSubmitting ? <Spinner /> : null}
        {isSubmitting ? t("connecting") : t("connectTransbankSubmit")}
      </Button>
    </form>
    <ConfirmDialog
      open={confirmOpen}
      onOpenChange={setConfirmOpen}
      tone="warning"
      title={tConfirm("payments-transbank-production.title")}
      description={tConfirm("payments-transbank-production.description")}
      confirmLabel={tConfirm("payments-transbank-production.confirm")}
      isPending={isSubmitting}
      impact={tConfirm("payments-transbank-production.impact", {
        code: childCommerceCode.trim(),
      })}
      onConfirm={async () => {
        try {
          await onSubmit({
            childCommerceCode: childCommerceCode.trim(),
            environment,
          });
          setConfirmOpen(false);
        } catch {
          return;
        }
      }}
    />
    </>
  );
}
