import { apiRequest } from "@/shared/api/http-client";
import type {
  CreateLeadRequest,
  Lead,
  LeadStatus,
  LeadsPage,
  LeadSummary,
} from "@/shared/types/leads";

type ListLeadsParams = {
  status?: LeadStatus;
  q?: string;
  limit: number;
  offset: number;
};

export const leadsApi = {
  create(payload: CreateLeadRequest) {
    return apiRequest<Lead>("/leads", {
      method: "POST",
      body: payload,
    });
  },
  async list(token: string, { status, q, limit, offset }: ListLeadsParams) {
    const search = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });

    if (status) {
      search.set("status", status);
    }

    const query = q?.trim();

    if (query) {
      search.set("q", query);
    }

    const response = await apiRequest<LeadsPage | Lead[]>(
      `/leads?${search.toString()}`,
      { token },
    );

    if (Array.isArray(response)) {
      const needle = query?.toLowerCase();
      const items = response.filter(
        (lead) =>
          (!status || lead.status === status) &&
          (!needle ||
            [lead.name, lead.email, lead.businessName].some(
              (field) => field?.toLowerCase().includes(needle)
            ))
      );

      return {
        items: items.slice(offset, offset + limit),
        total: items.length,
        limit,
        offset,
      };
    }

    return response;
  },
  summary(token: string) {
    return apiRequest<LeadSummary>("/leads/summary", { token });
  },
  updateStatus(token: string, leadId: string, status: LeadStatus) {
    return apiRequest<Lead>(`/leads/${leadId}`, {
      method: "PATCH",
      token,
      body: { status },
    });
  },
};
