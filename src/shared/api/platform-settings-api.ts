import { apiRequest } from "@/shared/api/http-client";
import type {
  SettingHistory,
  SettingsList,
  SettingsPatchRequest,
  SettingsPatchResult,
  SystemStatus,
} from "@/shared/types/platform-settings";

export const HISTORY_LIMIT = 50;

export const platformSettingsApi = {
  list(token: string) {
    return apiRequest<SettingsList>("/platform/settings", { token });
  },
  update(token: string, payload: SettingsPatchRequest) {
    return apiRequest<SettingsPatchResult>("/platform/settings", {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  history(token: string, key: string) {
    const search = new URLSearchParams({
      key,
      limit: String(HISTORY_LIMIT),
    });

    return apiRequest<SettingHistory>(
      `/platform/settings/history?${search.toString()}`,
      { token }
    );
  },
  systemStatus(token: string) {
    return apiRequest<SystemStatus>("/platform/system-status", { token });
  },
};
