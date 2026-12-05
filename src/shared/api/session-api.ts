import { apiRequest } from "@/shared/api/http-client";

export const sessionApi = {
  logout(refreshToken: string) {
    return apiRequest<void>("/auth/logout", {
      method: "POST",
      body: { refreshToken },
    });
  },
  logoutAll(token: string) {
    return apiRequest<void>("/auth/logout-all", {
      method: "POST",
      token,
    });
  },
};
