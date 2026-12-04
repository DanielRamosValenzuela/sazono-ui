"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/shared/lib/format";
import type { OrderStatus, QrOrderResponse } from "@/shared/types/order";
import { useCancelQrOrder } from "../lib/use-cancel-qr-order";

const DESTRUCTIVE_STATUSES: OrderStatus[] = ["PAYMENT_FAILED", "CANCELLED"];
const ATTENTION_STATUSES: OrderStatus[] = ["AWAITING_PAYMENT"];

type OrdersListProps = {
  qrToken: string;
  orders: QrOrderResponse[] | undefined;
};

export function OrdersList({ qrToken, orders }: OrdersListProps) {
  const t = useTranslations("QrPage");
  const cancel = useCancelQrOrder(qrToken);

  const visibleOrders = (orders ?? [])
    .filter((order) => order.status !== "DRAFT")
    .sort(
      (left, right) =>
        new Date(right.createdAt).getTime() -
        new Date(left.createdAt).getTime(),
    );

  if (visibleOrders.length === 0) {
    return null;
  }

  return (
    <details className="group mt-3 rounded-2xl border border-border/70 bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
        {t("orders_title", { count: visibleOrders.length })}
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <ul className="divide-y divide-border/60 border-t border-border/60 px-4">
        {visibleOrders.map((order) => (
          <li key={order.orderId} className="space-y-1 py-3">
            <div className="flex items-center justify-between gap-3">
              <Badge
                variant={
                  DESTRUCTIVE_STATUSES.includes(order.status)
                    ? "destructive"
                    : ATTENTION_STATUSES.includes(order.status)
                      ? "outline"
                      : "secondary"
                }
              >
                {t(`orders_status_${order.status}`)}
              </Badge>
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {formatMoney(Number(order.orderTotalAmount), "CLP")}
              </span>
            </div>
            {order.items.length > 0 ? (
              <p className="break-words text-xs leading-5 text-muted-foreground">
                {order.items
                  .map((item) => `${item.quantity}× ${item.name}`)
                  .join(", ")}
              </p>
            ) : null}
            {order.status === "AWAITING_PAYMENT" ||
            order.status === "PAYMENT_FAILED" ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-1 min-h-11 text-destructive hover:text-destructive"
                disabled={cancel.isCancelling}
                onClick={() => void cancel.cancelOrder(order.orderId)}
              >
                {t("cancelOrder_action")}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      {cancel.dialog}
    </details>
  );
}
