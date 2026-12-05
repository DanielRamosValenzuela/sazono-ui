import { apiRequest } from "@/shared/api/http-client";
import type {
  BranchPulseResponse,
  CreateStaffAlertRequest,
  StaffAlert,
} from "@/shared/types/staff-alerts";

export const PULSE_WAIT_SECONDS = 25;
const PULSE_TIMEOUT_MS = (PULSE_WAIT_SECONDS + 15) * 1000;

type PulseParams = {
  branchId: string;
  cursor?: number;
  wait?: number;
};

export const staffAlertsApi = {
  list(token: string, branchId: string) {
    return apiRequest<StaffAlert[]>(
      `/notifications/alerts?branchId=${encodeURIComponent(branchId)}`,
      { token }
    );
  },
  create(token: string, body: CreateStaffAlertRequest) {
    return apiRequest<StaffAlert>("/notifications/alerts", {
      method: "POST",
      token,
      body,
    });
  },
  waitPulse(token: string, params: PulseParams, signal?: AbortSignal) {
    const query = new URLSearchParams({
      branchId: params.branchId,
      wait: String(params.wait ?? PULSE_WAIT_SECONDS),
    });

    if (params.cursor !== undefined) {
      query.set("cursor", String(params.cursor));
    }

    return apiRequest<BranchPulseResponse>(
      `/notifications/pulse?${query.toString()}`,
      { token, signal, timeoutMs: PULSE_TIMEOUT_MS }
    );
  },
};
