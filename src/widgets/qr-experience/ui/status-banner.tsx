"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ChefHat,
  HandCoins,
  SplitSquareHorizontal,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { formatMoney } from "@/shared/lib/format";
import { cn } from "@/lib/utils";
import type { QrOrderResponse, OrderStatus, PaymentBillSummary } from "@/shared/types/order";
import { InlineAlert } from "@/shared/ui/inline-alert";

const PAYABLE_STATUSES: OrderStatus[] = ["AWAITING_PAYMENT", "PAYMENT_FAILED"];

const IN_PRODUCTION_STATUS_PRIORITY: OrderStatus[] = [
  "READY",
  "PARTIALLY_READY",
  "IN_PREPARATION",
  "ROUTED",
  "CONFIRMED",
];

type StatusBannerProps = {
  orders: QrOrderResponse[] | undefined;
  bill: PaymentBillSummary | null | undefined;
  onPayOrder: (order: QrOrderResponse) => void;
  onOpenBill: () => void;
  onOpenSplit?: (mode: "active") => void;
};

export function StatusBanner(props: StatusBannerProps) {
  return (
    <>
      <CancelledNotice orders={props.orders} />
      <MainBanner {...props} />
    </>
  );
}

function CancelledNotice({ orders }: { orders: QrOrderResponse[] | undefined }) {
  const t = useTranslations("QrPage");
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const cancelledOrders = (orders ?? []).filter(
    (order) =>
      order.status === "CANCELLED" && !dismissedIds.includes(order.orderId)
  );

  if (cancelledOrders.length === 0) {
    return null;
  }

  return (
    <InlineAlert
      role="status"
      tone="danger"
      className="mt-5 flex items-start gap-2.5 rounded-2xl px-4 py-3 text-foreground"
    >
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
      <span className="flex-1 text-sm font-medium text-foreground">
        {t("orderHint_CANCELLED")}
      </span>
      <button
        type="button"
        aria-label={t("banner_dismiss")}
        onClick={() =>
          setDismissedIds((current) => [
            ...current,
            ...cancelledOrders.map((order) => order.orderId),
          ])
        }
        className="-m-2 flex size-10 shrink-0 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
      >
        <X className="size-4" />
      </button>
    </InlineAlert>
  );
}

function MainBanner({
  orders,
  bill,
  onPayOrder,
  onOpenBill,
  onOpenSplit,
}: StatusBannerProps) {
  const t = useTranslations("QrPage");

  const payableOrders = (orders ?? []).filter((order) =>
    PAYABLE_STATUSES.includes(order.status)
  );
  const remainingAmount = bill ? Number(bill.remainingAmount) : 0;

  if (payableOrders.length > 0) {
    return (
      <div className="mt-5 flex flex-col gap-2">
        {payableOrders.map((order) => {
          const failed = order.status === "PAYMENT_FAILED";
          const Icon = failed ? AlertTriangle : HandCoins;
          const count = order.items.reduce((total, item) => total + item.quantity, 0);

          return (
            <button
              key={order.orderId}
              type="button"
              onClick={() => onPayOrder(order)}
              className={cn(
                "flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors",
                failed
                  ? "border-destructive/30 bg-destructive/10 hover:bg-destructive/15"
                  : "border-primary/30 bg-primary/10 hover:bg-primary/15"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={cn("size-5 shrink-0", failed ? "text-destructive" : "text-primary")}
                />
                <span className="text-sm font-medium text-foreground">
                  {t(failed ? "banner_paymentFailed_title" : "banner_payOrder_title", {
                    count,
                    amount: formatMoney(Number(order.orderTotalAmount), "CLP"),
                  })}
                </span>
              </span>
              <span
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-xs font-semibold",
                  failed
                    ? "bg-destructive text-destructive-foreground"
                    : "bg-primary text-primary-foreground"
                )}
              >
                {t(failed ? "banner_paymentFailed_cta" : "banner_payOrder_cta")}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  if (remainingAmount > 0 && bill?.activeSplit && onOpenSplit) {
    return (
      <div className="mt-5 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => onOpenSplit("active")}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-left transition-colors hover:bg-primary/15"
        >
          <span className="flex items-center gap-2.5">
            <SplitSquareHorizontal className="size-5 shrink-0 text-primary" />
            <span className="text-sm font-medium text-foreground">
              {t("split_banner_title", {
                paid: bill.activeSplit.paidCount,
                total: bill.activeSplit.participantCount,
              })}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            {t("split_banner_cta")}
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenBill}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card px-4 py-3 text-left transition-colors hover:bg-muted"
        >
          <span className="flex items-center gap-2.5">
            <HandCoins className="size-5 shrink-0 text-primary" />
            <span className="text-sm font-medium text-foreground">
              {t("banner_pendingBill_title", {
                amount: formatMoney(remainingAmount, "CLP"),
              })}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            {t("banner_pendingBill_cta")}
          </span>
        </button>
      </div>
    );
  }

  if (remainingAmount > 0) {
    return (
      <button
        type="button"
        onClick={onOpenBill}
        className="mt-5 flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-left transition-colors hover:bg-primary/15"
      >
        <span className="flex items-center gap-2.5">
          <HandCoins className="size-5 shrink-0 text-primary" />
          <span className="text-sm font-medium text-foreground">
            {t("banner_pendingBill_title", {
              amount: formatMoney(remainingAmount, "CLP"),
            })}
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
          {t("banner_pendingBill_cta")}
        </span>
      </button>
    );
  }

  const inProductionStatus = IN_PRODUCTION_STATUS_PRIORITY.find((status) =>
    (orders ?? []).some((order) => order.status === status)
  );

  if (inProductionStatus) {
    return (
      <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-border/70 bg-muted/50 px-4 py-3">
        <ChefHat className="size-5 shrink-0 text-muted-foreground" />
        <span className="text-sm text-foreground">
          {t(`orderHint_${inProductionStatus}`)}
        </span>
      </div>
    );
  }

  return null;
}
