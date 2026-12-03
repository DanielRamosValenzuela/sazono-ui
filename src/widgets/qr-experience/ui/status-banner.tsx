"use client";

import { useState } from "react";
import { AlertTriangle, ChefHat, HandCoins, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { formatMoney } from "@/shared/lib/format";
import type { OrderResponse, OrderStatus, PaymentBillSummary } from "@/shared/types/order";

const PAYABLE_STATUSES: OrderStatus[] = ["AWAITING_PAYMENT", "PAYMENT_FAILED"];

const IN_PRODUCTION_STATUS_PRIORITY: OrderStatus[] = [
  "READY",
  "PARTIALLY_READY",
  "IN_PREPARATION",
  "ROUTED",
  "CONFIRMED",
];

type StatusBannerProps = {
  orders: OrderResponse[] | undefined;
  bill: PaymentBillSummary | null | undefined;
  onPayOrder: (order: OrderResponse) => void;
  onOpenBill: () => void;
};

export function StatusBanner(props: StatusBannerProps) {
  return (
    <>
      <CancelledNotice orders={props.orders} />
      <MainBanner {...props} />
    </>
  );
}

function CancelledNotice({ orders }: { orders: OrderResponse[] | undefined }) {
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
    <div
      role="status"
      className="mt-5 flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3"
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
    </div>
  );
}

function MainBanner({
  orders,
  bill,
  onPayOrder,
  onOpenBill,
}: StatusBannerProps) {
  const t = useTranslations("QrPage");

  const payableOrder = (orders ?? []).find((order) =>
    PAYABLE_STATUSES.includes(order.status)
  );
  const remainingAmount = bill ? Number(bill.remainingAmount) : 0;

  if (payableOrder?.status === "PAYMENT_FAILED") {
    return (
      <button
        type="button"
        onClick={() => onPayOrder(payableOrder)}
        className="mt-5 flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-left transition-colors hover:bg-destructive/15"
      >
        <span className="flex items-center gap-2.5">
          <AlertTriangle className="size-5 shrink-0 text-destructive" />
          <span className="text-sm font-medium text-foreground">
            {t("banner_paymentFailed_title")}
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-destructive px-3 py-1 text-xs font-semibold text-destructive-foreground">
          {t("banner_paymentFailed_cta")}
        </span>
      </button>
    );
  }

  if (payableOrder) {
    return (
      <button
        type="button"
        onClick={() => onPayOrder(payableOrder)}
        className="mt-5 flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-left transition-colors hover:bg-primary/15"
      >
        <span className="flex items-center gap-2.5">
          <HandCoins className="size-5 shrink-0 text-primary" />
          <span className="text-sm font-medium text-foreground">
            {t("banner_payOrder_title")}
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
          {t("banner_payOrder_cta")}
        </span>
      </button>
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
