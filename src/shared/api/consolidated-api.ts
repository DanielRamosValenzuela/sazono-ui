import { apiDownload, apiRequest } from "@/shared/api/http-client";
import type {
  ConsolidatedStatus,
  ConsolidatedSummary,
  ConsolidatedSummaryParams,
} from "@/shared/types/consolidated";

function summaryQuery(
  params: ConsolidatedSummaryParams,
  extra: Record<string, string> = {}
) {
  const query = new URLSearchParams();

  if (params.from && params.to) {
    query.set("from", params.from);
    query.set("to", params.to);
  } else if (params.period) {
    query.set("period", params.period);
  }

  if (params.branchIds) {
    query.set("branchIds", params.branchIds);
  }

  if (params.compare && !extra.format) {
    query.set("compare", "previous");
  }

  for (const [key, value] of Object.entries(extra)) {
    query.set(key, value);
  }

  return query.toString();
}

function statusQuery(branchIds?: string) {
  return branchIds ? `?${new URLSearchParams({ branchIds }).toString()}` : "";
}

export const consolidatedApi = {
  getSummary(token: string, params: ConsolidatedSummaryParams) {
    return apiRequest<ConsolidatedSummary>(
      `/analytics/restaurant/summary?${summaryQuery(params)}`,
      { token }
    );
  },
  getStatus(token: string, branchIds?: string) {
    return apiRequest<ConsolidatedStatus>(
      `/analytics/restaurant/status${statusQuery(branchIds)}`,
      { token }
    );
  },
  downloadSummaryCsv(
    token: string,
    params: ConsolidatedSummaryParams,
    locale: string
  ) {
    return apiDownload(
      `/analytics/restaurant/summary?${summaryQuery(params, { format: "csv", locale })}`,
      token
    );
  },
};
