import { apiRequest } from "@/shared/api/http-client";
import type {
  CreatePlatformAdminRequest,
  PlatformAdmin,
  PlatformAdminsList,
  SupportSessionsList,
  UpdatePlatformAdminRequest,
} from "@/shared/types/platform-team";

export const SUPPORT_SESSIONS_LIMIT = 50;

export type ListSupportSessionsParams = {
  restaurantId?: string;
  limit?: number;
};

export const platformTeamApi = {
  list(token: string) {
    return apiRequest<PlatformAdminsList>("/platform/admins", { token });
  },
  create(token: string, payload: CreatePlatformAdminRequest) {
    return apiRequest<PlatformAdmin>("/platform/admins", {
      method: "POST",
      token,
      body: { ...payload, role: "SUPPORT" },
    });
  },
  update(token: string, adminId: string, payload: UpdatePlatformAdminRequest) {
    return apiRequest<PlatformAdmin>(
      `/platform/admins/${encodeURIComponent(adminId)}`,
      { method: "PATCH", token, body: payload }
    );
  },
  listSupportSessions(
    token: string,
    { restaurantId, limit = SUPPORT_SESSIONS_LIMIT }: ListSupportSessionsParams = {}
  ) {
    const search = new URLSearchParams({
      limit: String(Math.min(Math.max(Math.trunc(limit), 1), SUPPORT_SESSIONS_LIMIT)),
    });

    if (restaurantId) {
      search.set("restaurantId", restaurantId);
    }

    return apiRequest<SupportSessionsList>(
      `/platform/support-sessions?${search.toString()}`,
      { token }
    );
  },
};
