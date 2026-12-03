"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleAlert, Clock3, XCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { routing } from "@/i18n/routing";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { paymentAccountsApi } from "@/shared/api/payment-accounts-api";
import { formatMoney } from "@/shared/lib/format";
import { readPaymentRedirectReturnTarget } from "@/shared/lib/payment-redirect-return-path";
import { Spinner } from "@/components/ui/spinner";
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
            <ResultStatus
              status={confirmQuery.data.status}
              amount={confirmQuery.data.payment?.amount}
              currency={confirmQuery.data.payment?.currency}
            />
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
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </div>
      <h1 className="font-heading text-2xl font-bold">{title}</h1>
      <p className="text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}

type ResultStatusProps = {
  status: "APPROVED" | "REJECTED" | "ABORTED" | "TIMEOUT";
  amount?: string;
  currency?: string;
};

function ResultStatus({ status, amount, currency }: ResultStatusProps) {
  const t = useTranslations("PaymentReturn");

  if (status === "APPROVED") {
    return (
      <ReturnStatus
        icon={<CheckCircle2 className="size-7" />}
        title={t("approvedTitle")}
        description={
          amount
            ? t("approvedDescriptionWithAmount", {
                amount: formatMoney(amount, currency ?? "CLP"),
              })
            : t("approvedDescription")
        }
      />
    );
  }

  if (status === "ABORTED") {
    return (
      <ReturnStatus
        icon={<XCircle className="size-7" />}
        title={t("abortedTitle")}
        description={t("abortedDescription")}
      />
    );
  }

  if (status === "TIMEOUT") {
    return (
      <ReturnStatus
        icon={<Clock3 className="size-7" />}
        title={t("timeoutTitle")}
        description={t("timeoutDescription")}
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
