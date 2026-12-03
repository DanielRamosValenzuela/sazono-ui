"use client";

import { CheckCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { OrderResponse } from "@/shared/types/order";

type ReadyStationDelivery = {
  stationTicketId: string;
  stationName: string;
};

export function getReadyStationDeliveries(
  order: OrderResponse,
): ReadyStationDelivery[] {
  if (
    order.status === "READY" ||
    order.status === "DELIVERED" ||
    order.status === "CANCELLED"
  ) {
    return [];
  }

  return (order.stationTickets ?? [])
    .filter(
      (ticket) =>
        ticket.status === "READY" &&
        order.items.some(
          (item) =>
            item.preparationStation?.preparationStationId ===
              ticket.preparationStationId &&
            item.status !== "DELIVERED" &&
            item.status !== "CANCELLED",
        ),
    )
    .map((ticket) => ({
      stationTicketId: ticket.stationTicketId,
      stationName: ticket.stationName,
    }));
}

type StationDeliverActionsProps = {
  order: OrderResponse;
  pendingTicketId: string | null;
  onDeliver: (stationTicketId: string) => void;
};

export function StationDeliverActions({
  order,
  pendingTicketId,
  onDeliver,
}: StationDeliverActionsProps) {
  const t = useTranslations("FloorConsole");
  const deliveries = getReadyStationDeliveries(order);

  if (deliveries.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {deliveries.map((delivery) => {
        const isPending = pendingTicketId === delivery.stationTicketId;

        return (
          <Button
            key={delivery.stationTicketId}
            type="button"
            variant="outline"
            className="min-h-11 flex-1 rounded-full"
            disabled={pendingTicketId !== null}
            onClick={() => onDeliver(delivery.stationTicketId)}
          >
            {isPending ? <Spinner /> : <CheckCheck className="size-4" />}
            {t("deliverStationAction", { station: delivery.stationName })}
          </Button>
        );
      })}
    </div>
  );
}
