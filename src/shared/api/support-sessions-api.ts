import { apiRequest } from "@/shared/api/http-client";
import { VIEW_AS_END_PATH } from "@/shared/lib/view-as";

export type StartSupportSessionRequest = {
  restaurantId: string;
  reason: string;
};

export type StartSupportSessionResponse = {
  sessionId: string;
  accessToken: string;
  expiresAt: string;
  restaurant: { id: string; name: string; slug: string };
  operatorFirstName: string;
};

export type EndSupportSessionResponse = {
  sessionId: string;
  endedAt: string;
};

export const supportSessionsApi = {
  start(token: string, body: StartSupportSessionRequest) {
    return apiRequest<StartSupportSessionResponse>(
      "/platform/support-sessions",
      { method: "POST", token, body }
    );
  },
  end(token: string, sessionId: string) {
    return apiRequest<EndSupportSessionResponse>(
      `/platform/support-sessions/${encodeURIComponent(sessionId)}/end`,
      { method: "POST", token }
    );
  },
  endCurrent(token: string) {
    return apiRequest<EndSupportSessionResponse>(VIEW_AS_END_PATH, {
      method: "POST",
      token,
    });
  },
};
