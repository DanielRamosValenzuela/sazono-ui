import { publicEnv } from "@/shared/config/public-env";
import { apiRequest, fetchOk } from "@/shared/api/http-client";
import type {
  FinalizeResult,
  StatementDetail,
  StatementRow,
  StatementsList,
  StatementStatusUpdate,
} from "@/shared/types/platform-billing";

export const platformBillingApi = {
  list(token: string, period: string) {
    return apiRequest<StatementsList>(
      `/platform/statements?period=${encodeURIComponent(period)}`,
      { token }
    );
  },
  detail(token: string, restaurantId: string, period: string) {
    return apiRequest<StatementDetail>(
      `/platform/statements/${restaurantId}?period=${encodeURIComponent(period)}`,
      { token }
    );
  },
  finalize(token: string, period: string) {
    return apiRequest<FinalizeResult>(
      `/platform/statements/${encodeURIComponent(period)}/finalize`,
      { method: "POST", token }
    );
  },
  updateStatus(
    token: string,
    restaurantId: string,
    period: string,
    payload: StatementStatusUpdate
  ) {
    return apiRequest<StatementRow>(
      `/platform/statements/${restaurantId}/${encodeURIComponent(period)}`,
      { method: "PATCH", token, body: payload }
    );
  },
  reissue(token: string, restaurantId: string, period: string) {
    return apiRequest<StatementRow>(
      `/platform/statements/${restaurantId}/${encodeURIComponent(period)}/reissue`,
      { method: "POST", token }
    );
  },
  async downloadCsv(token: string, period: string) {
    const response = await fetchOk(
      `${publicEnv.apiBaseUrl}/platform/statements/export?period=${encodeURIComponent(period)}&format=csv`,
      { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
    );

    return response.blob();
  },
};
