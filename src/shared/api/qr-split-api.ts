import { apiRequest } from "@/shared/api/http-client";
import type {
  CreateDinerBillSplitRequest,
  DinerBillSplit,
  QrBillItems,
} from "@/shared/types/qr-split";

function base(qrToken: string) {
  return `/qr/tables/${encodeURIComponent(qrToken)}/bill`;
}

export const qrSplitApi = {
  getBillItems(qrToken: string) {
    return apiRequest<QrBillItems>(`${base(qrToken)}/items`);
  },
  getCurrentBillSplit(qrToken: string) {
    return apiRequest<DinerBillSplit | null>(`${base(qrToken)}/splits/current`);
  },
  createBillSplit(
    qrToken: string,
    payload: CreateDinerBillSplitRequest,
    idempotencyKey?: string
  ) {
    return apiRequest<DinerBillSplit>(`${base(qrToken)}/splits`, {
      method: "POST",
      body: payload,
      ...(idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : {}),
    });
  },
  cancelBillSplit(qrToken: string) {
    return apiRequest<DinerBillSplit>(`${base(qrToken)}/splits/current/cancel`, {
      method: "POST",
    });
  },
};
