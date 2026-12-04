import { apiRequest } from "@/shared/api/http-client";
import type { CashClosePreview } from "@/shared/types/cash";

export function getCashClosePreview(
  token: string,
  branchId: string,
  sessionId: string,
) {
  return apiRequest<CashClosePreview>(
    `/branches/${branchId}/cash-sessions/${sessionId}/close-preview`,
    { token },
  );
}
