import { apiRequest } from "@/shared/api/http-client";
import type { AuditLogsFilters, AuditLogsPage } from "@/shared/types/audit-logs";

export const auditLogsApi = {
  list(token: string, branchId: string, filters: AuditLogsFilters) {
    const search = new URLSearchParams();

    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== "") {
        search.set(key, String(value));
      }
    }

    const query = search.toString();

    return apiRequest<AuditLogsPage>(
      `/branches/${branchId}/audit-logs${query ? `?${query}` : ""}`,
      { token },
    );
  },
};
