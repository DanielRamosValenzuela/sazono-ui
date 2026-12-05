import { apiRequest } from "@/shared/api/http-client";

const RECOVERY_TIMEOUT_MS = 60_000;

export const passwordRecoveryApi = {
  requestReset(payload: { email: string; locale: string }) {
    return apiRequest<{ accepted: boolean }>("/auth/password/forgot", {
      method: "POST",
      body: payload,
      timeoutMs: RECOVERY_TIMEOUT_MS,
    });
  },
  resetPassword(payload: { token: string; newPassword: string }) {
    return apiRequest<{ reset: boolean }>("/auth/password/reset", {
      method: "POST",
      body: payload,
      timeoutMs: RECOVERY_TIMEOUT_MS,
    });
  },
};
