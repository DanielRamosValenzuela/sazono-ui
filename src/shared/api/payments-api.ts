import { apiRequest } from "@/shared/api/http-client";
import type { BillSplit, CreateBillSplitRequest } from "@/shared/types/billing";
import type { PaymentResult, PayStaffBillRequest } from "@/shared/types/order";

export const paymentsApi = {
  payBill(
    token: string,
    billId: string,
    payload: PayStaffBillRequest,
    idempotencyKey?: string,
  ) {
    return apiRequest<PaymentResult>(`/payments/bills/${billId}`, {
      method: "POST",
      token,
      body: payload,
      ...(idempotencyKey
        ? { headers: { "Idempotency-Key": idempotencyKey } }
        : {}),
    });
  },
  createBillSplit(token: string, billId: string, payload: CreateBillSplitRequest) {
    return apiRequest<BillSplit>(`/payments/bills/${billId}/splits`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  cancelBillSplit(token: string, billId: string) {
    return apiRequest<BillSplit>(
      `/payments/bills/${billId}/splits/current/cancel`,
      { method: "POST", token },
    );
  },
  getCurrentBillSplit(token: string, billId: string) {
    return apiRequest<BillSplit | null>(`/payments/bills/${billId}/splits/current`, {
      token,
    });
  },
};
