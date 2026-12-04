import { apiRequest } from "@/shared/api/http-client";

export type StaffAppConfig = {
  minVersionCode: number;
  latestVersionName: string | null;
  downloadUrl: string | null;
};

export const appConfigApi = {
  getStaffApp() {
    return apiRequest<StaffAppConfig>("/app-config/staff-app");
  },
};
