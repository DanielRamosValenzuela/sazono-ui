import { apiRequest } from "@/shared/api/http-client";
import type {
  BranchReadySummaryItem,
  CreateWaiterOrderRequest,
  OrderResponse,
} from "@/shared/types/order";

export const ordersApi = {
  createWaiterOrder(
    token: string,
    payload: CreateWaiterOrderRequest,
    idempotencyKey?: string
  ) {
    return apiRequest<OrderResponse>("/orders", {
      method: "POST",
      token,
      body: payload,
      ...(idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : {}),
    });
  },
  cancelOrder(token: string, orderId: string, payload: { reason?: string } = {}) {
    return apiRequest<OrderResponse>(`/orders/${orderId}/cancel`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  listSessionOrders(token: string, tableSessionId: string) {
    return apiRequest<OrderResponse[]>(
      `/orders?tableSessionId=${encodeURIComponent(tableSessionId)}`,
      {
        token,
      }
    );
  },
  deliverOrder(token: string, orderId: string, stationTicketIds?: string[]) {
    return apiRequest<OrderResponse>(`/orders/${orderId}/deliver`, {
      method: "POST",
      token,
      ...(stationTicketIds ? { body: { stationTicketIds } } : {}),
    });
  },
  listBranchReadySummary(token: string, branchId: string) {
    return apiRequest<BranchReadySummaryItem[]>(
      `/orders/branch-ready-summary?branchId=${encodeURIComponent(branchId)}`,
      {
        token,
      }
    );
  },
};
