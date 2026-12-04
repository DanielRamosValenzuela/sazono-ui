import { publicEnv } from "@/shared/config/public-env";
import { apiRequest, fetchOk } from "@/shared/api/http-client";
import type {
  ConnectTaxProviderRequest,
  TaxDocument,
  TaxDocumentListParams,
  TaxProviderState,
} from "@/shared/types/tax-documents";

const LIST_FILTER_KEYS = [
  "status",
  "type",
  "folio",
  "from",
  "to",
  "before",
  "beforeId",
] as const;

export const taxDocumentsApi = {
  getProvider(token: string, branchId: string) {
    return apiRequest<TaxProviderState>(`/branches/${branchId}/tax-provider`, {
      token,
    });
  },
  connectProvider(
    token: string,
    branchId: string,
    payload: ConnectTaxProviderRequest
  ) {
    return apiRequest<TaxProviderState>(`/branches/${branchId}/tax-provider`, {
      method: "PUT",
      token,
      body: payload,
    });
  },
  disconnectProvider(token: string, branchId: string) {
    return apiRequest<void>(`/branches/${branchId}/tax-provider`, {
      method: "DELETE",
      token,
    });
  },
  list(
    token: string,
    branchId: string,
    params: TaxDocumentListParams = {}
  ) {
    const query = new URLSearchParams();

    for (const key of LIST_FILTER_KEYS) {
      const value = params[key];

      if (value !== undefined && value !== "") {
        query.set(key, String(value));
      }
    }

    query.set("limit", String(params.limit ?? 50));

    return apiRequest<TaxDocument[]>(
      `/branches/${branchId}/tax-documents?${query.toString()}`,
      { token }
    );
  },
  listForBill(token: string, branchId: string, billId: string) {
    return apiRequest<TaxDocument[]>(
      `/branches/${branchId}/bills/${billId}/tax-documents`,
      { token }
    );
  },
  retry(token: string, id: string) {
    return apiRequest<TaxDocument>(`/tax-documents/${id}/retry`, {
      method: "POST",
      token,
    });
  },
  retryAll(token: string, branchId: string) {
    return apiRequest<{ requeued: number; needsReissue: number }>(
      `/branches/${branchId}/tax-documents/retry-all`,
      { method: "POST", token }
    );
  },
  reissue(token: string, id: string) {
    return apiRequest<TaxDocument>(`/tax-documents/${id}/reissue`, {
      method: "POST",
      token,
    });
  },
  async fetchPdf(token: string, id: string) {
    const response = await fetchOk(
      `${publicEnv.apiBaseUrl}/tax-documents/${id}/pdf`,
      { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
    );

    return response.blob();
  },
};
