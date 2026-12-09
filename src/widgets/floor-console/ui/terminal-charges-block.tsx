"use client";

import { useQuery } from "@tanstack/react-query";
import { CreditCard } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cardTerminalsApi } from "@/shared/api/card-terminals-api";
import { formatAppDateTime, formatMoney } from "@/shared/lib/format";
import { useServerDetailText } from "@/shared/lib/server-detail-text";
import type { StatusTone } from "@/shared/lib/status-tone";
import { InlineAlert } from "@/shared/ui/inline-alert";
import type {
  TerminalCharge,
  TerminalChargeStatus,
} from "@/shared/types/card-terminals";

const CHARGE_TONE: Record<TerminalChargeStatus, StatusTone> = {
  PENDING: "warning",
  SENT: "info",
  APPROVED: "success",
  DECLINED: "destructive",
  CANCELLED: "neutral",
  EXPIRED: "neutral",
  UNKNOWN: "warning",
};

type TerminalChargesBlockProps = {
  token: string;
  branchId: string;
  billId: string;
};

export function TerminalChargesBlock({
  token,
  branchId,
  billId,
}: TerminalChargesBlockProps) {
  const t = useTranslations("FloorConsole");
  const query = useQuery({
    queryKey: ["terminal-charges", "bill", branchId, billId],
    queryFn: () => cardTerminalsApi.chargesForBill(token, branchId, billId),
    staleTime: 15_000,
    retry: false,
  });

  if (query.isPending) {
    return (
      <div aria-busy="true">
        <Skeleton className="h-16 w-full rounded-2xl" />
        <span className="sr-only">{t("terminalChargesLoading")}</span>
      </div>
    );
  }

  if (query.isError) {
    return (
      <InlineAlert className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-xs">
        <span>{t("terminalChargesLoadError")}</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void query.refetch()}
        >
          {t("terminalChargesRetry")}
        </Button>
      </InlineAlert>
    );
  }

  return <TerminalChargesList charges={query.data} />;
}

export function TerminalChargesList({ charges }: { charges: TerminalCharge[] }) {
  const t = useTranslations("FloorConsole");
  const locale = useLocale();
  const detail = useServerDetailText();

  if (charges.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">{t("terminalChargesEmpty")}</p>
    );
  }

  return (
    <section
      aria-label={t("terminalChargesTitle")}
      className="space-y-2 rounded-2xl border border-border/70 bg-background/40 p-3"
    >
      <div className="flex items-center gap-2 text-primary">
        <CreditCard className="size-4" />
        <p className="text-xs font-semibold uppercase tracking-[0.22em]">
          {t("terminalChargesTitle")}
        </p>
      </div>
      <ul className="space-y-2">
        {charges.map((charge) => {
          const card = [
            charge.cardBrand,
            charge.cardLast4 ? `•••• ${charge.cardLast4}` : null,
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <li key={charge.id} className="space-y-1 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">
                  {charge.terminalName ?? "—"} ·{" "}
                  {formatMoney(charge.totalAmount, charge.currency)}
                </p>
                <Badge variant={CHARGE_TONE[charge.status]}>
                  {t(`terminalChargeStatus_${charge.status}`)}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {formatAppDateTime(charge.createdAt, locale, {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
                {card ? ` · ${card}` : ""}
                {charge.authorizationCode
                  ? ` · ${t("terminalChargeAuth", { code: charge.authorizationCode })}`
                  : ""}
              </p>
              {detail(charge.failureReason) ? (
                <p className="text-xs text-muted-foreground">{detail(charge.failureReason)}</p>
              ) : null}
              {charge.manualResolution ? (
                <p className="text-xs text-muted-foreground">
                  {t("terminalChargeManual")}
                  {charge.resolutionNote ? `: ${charge.resolutionNote}` : ""}
                </p>
              ) : null}
              {charge.status === "APPROVED" ? (
                <p
                  className={
                    charge.paymentId
                      ? "text-xs text-muted-foreground"
                      : "text-xs font-medium text-warning"
                  }
                >
                  {t(charge.paymentId ? "terminalChargeLinked" : "terminalChargeUnlinked")}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
