import { apiRequest } from "@/shared/api/http-client";
import type { PaymentIntegrityReport } from "@/shared/types/payments";

export const paymentIntegrityApi = {
  get(token: string, days: number) {
    return apiRequest<PaymentIntegrityReport>(`/payments/integrity?days=${days}`, {
      token,
    });
  },
};
