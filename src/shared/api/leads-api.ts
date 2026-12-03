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
  async list(token: string, { status, limit, offset }: ListLeadsParams) {
    const search = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });

    if (status) {
      search.set("status", status);
    }

    const response = await apiRequest<LeadsPage | Lead[]>(
      `/leads?${search.toString()}`,
      { token },
    );

    if (Array.isArray(response)) {
      const items = status
        ? response.filter((lead) => lead.status === status)
        : response;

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
