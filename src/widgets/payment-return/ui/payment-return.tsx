"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  CircleAlert,
  Clock3,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { routing } from "@/i18n/routing";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { paymentAccountsApi } from "@/shared/api/payment-accounts-api";
import { formatMoney } from "@/shared/lib/format";
import { readPaymentRedirectReturnTarget } from "@/shared/lib/payment-redirect-return-path";
import type { ConfirmRedirectPaymentResponse } from "@/shared/types/payments";
import { Spinner } from "@/components/ui/spinner";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

type PaymentReturnProps = {
  tokenWs?: string;
  tbkToken?: string;
  tbkOrdenCompra?: string;
  tbkIdSesion?: string;
};

export function PaymentReturn({
  tokenWs,
  tbkToken,
  tbkOrdenCompra,
  tbkIdSesion,
}: PaymentReturnProps) {
  const t = useTranslations("PaymentReturn");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const search = useSearchParams().toString();
  const [returnPath, setReturnPath] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const localeChecked = useRef(false);
  const hasParams = Boolean(tokenWs || tbkToken);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const target = readPaymentRedirectReturnTarget();

      const alreadyChecked = localeChecked.current;
      localeChecked.current = true;

      if (
        !alreadyChecked &&
        target?.locale &&
        target.locale !== locale &&
        (routing.locales as readonly string[]).includes(target.locale)
      ) {
        router.replace(search ? `${pathname}?${search}` : pathname, {
          locale: target.locale as (typeof routing.locales)[number],
        });
        return;
      }

      setReturnPath(target?.path ?? null);
      setReady(true);
    });

    return () => cancelAnimationFrame(frame);
  }, [locale, pathname, router, search]);

  const confirmQuery = useQuery({
    queryKey: [
      "payment-return",
      tokenWs ?? null,
      tbkToken ?? null,
      tbkOrdenCompra ?? null,
      tbkIdSesion ?? null,
    ],
    queryFn: () =>
      paymentAccountsApi.confirmTransbankReturn({
        token_ws: tokenWs,
        TBK_TOKEN: tbkToken,
        TBK_ORDEN_COMPRA: tbkOrdenCompra,
        TBK_ID_SESION: tbkIdSesion,
      }),
    enabled: ready && hasParams,
    retry: false,
  });

  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-dvh flex-col text-foreground">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-5">
        <div className="flex items-center justify-between gap-3">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-16 text-center">
          {!hasParams ? (
            <ReturnStatus
              icon={<CircleAlert className="size-7" />}
              title={t("noInfoTitle")}
              description={t("noInfoDescription")}
            />
          ) : confirmQuery.isPending ? (
            <ReturnStatus
              icon={<Spinner className="size-7" />}
              title={t("loadingTitle")}
              description={t("loadingDescription")}
            />
          ) : confirmQuery.isError ? (
            <ReturnStatus
              icon={<CircleAlert className="size-7" />}
              title={t("errorTitle")}
              description={t("errorDescription")}
            />
          ) : (
            <ResultStatus result={confirmQuery.data} />
          )}

          {returnPath ? (
            <Link
              href={returnPath}
              className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
            >
              {t("backToTableButton")}
            </Link>
          ) : ready ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {t("scanToReturnHint")}
            </p>
          ) : null}
        </div>
      </div>
    </main>
  );
}

function ReturnStatus({
  icon,
  title,
  description,
  place,
  followUp,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  place?: string;
  followUp?: string | null;
}) {
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </div>
      <h1 className="font-heading text-2xl font-bold">{title}</h1>
      <p className="text-sm leading-6 text-muted-foreground">{description}</p>
      {place ? (
        <p className="text-sm font-medium text-foreground">{place}</p>
      ) : null}
      {followUp ? (
        <p className="text-sm leading-6 text-muted-foreground">{followUp}</p>
      ) : null}
    </div>
  );
}

const SENT_ORDER_STATUSES: readonly string[] = [
  "CONFIRMED",
  "ROUTED",
  "IN_PREPARATION",
  "PARTIALLY_READY",
  "READY",
  "DELIVERED",
];

function ResultStatus({ result }: { result: ConfirmRedirectPaymentResponse }) {
  const t = useTranslations("PaymentReturn");
  const { status, payment, context } = result;
  const kind = result.failureCode ?? status;

  if (status === "APPROVED") {
    const place = context
      ? [
          context.restaurantName,
          context.branchName,
          context.tableLabel
            ? t("placeTable", { table: context.tableLabel })
            : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : "";

    let followUp: string | null = null;

    if (context?.kind === "ORDER") {
      followUp =
        payment?.order && SENT_ORDER_STATUSES.includes(payment.order.status)
          ? t("approvedOrderSent")
          : null;
    } else if (context?.kind === "BILL") {
      followUp =
        payment && Number(payment.bill.remainingAmount) > 0
          ? t("approvedBillRemaining", {
              amount: formatMoney(
                payment.bill.remainingAmount,
                payment.currency ?? "CLP"
              ),
            })
          : t("approvedBillSettled");
    } else if (context?.kind === "SPLIT_PARTICIPANT") {
      followUp = t("approvedSplit");
    }

    return (
      <ReturnStatus
        icon={<CheckCircle2 className="size-7" />}
        title={t("approvedTitle")}
        description={
          payment?.amount
            ? t("approvedDescriptionWithAmount", {
                amount: formatMoney(payment.amount, payment.currency ?? "CLP"),
              })
            : t("approvedDescription")
        }
        place={place}
        followUp={followUp}
      />
    );
  }

  if (kind === "PAYMENT_ABORTED" || kind === "ABORTED") {
    return (
      <ReturnStatus
        icon={<XCircle className="size-7" />}
        title={t("abortedTitle")}
        description={t("abortedDescription")}
      />
    );
  }

  if (kind === "PAYMENT_TIMEOUT" || kind === "TIMEOUT") {
    return (
      <ReturnStatus
        icon={<Clock3 className="size-7" />}
        title={t("timeoutTitle")}
        description={t("timeoutDescription")}
      />
    );
  }

  if (kind === "PAYMENT_NOT_FOUND") {
    return (
      <ReturnStatus
        icon={<CircleAlert className="size-7" />}
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
      />
    );
  }

  if (kind === "PAYMENT_APPROVED_UNRECONCILED") {
    return (
      <div className="flex w-full flex-col items-center gap-4">
        <div className="flex size-16 items-center justify-center rounded-full bg-warning/15 text-warning">
          <TriangleAlert className="size-7" aria-hidden />
        </div>
        <InlineAlert
          tone="warning"
          role="alert"
          className="w-full text-left"
        >
          <h1 className="font-heading text-lg font-bold">
            {t("approvedUnreconciledTitle")}
          </h1>
          <p className="mt-1 leading-6">
            {t("approvedUnreconciledDescription")}
          </p>
        </InlineAlert>
      </div>
    );
  }

  if (kind === "GATEWAY_UNAVAILABLE") {
    return (
      <ReturnStatus
        icon={<CircleAlert className="size-7" />}
        title={t("errorTitle")}
        description={t("errorDescription")}
      />
    );
  }

  return (
    <ReturnStatus
      icon={<CircleAlert className="size-7" />}
      title={t("rejectedTitle")}
      description={t("rejectedDescription")}
    />
  );
}
