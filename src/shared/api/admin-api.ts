import { apiRequest } from "@/shared/api/http-client";
import type {
  BranchSummary,
  CreateBranchRequest,
  CreateBranchResponse,
  CreateStaffUserRequest,
  RestaurantBootstrapRequest,
  RestaurantBootstrapResponse,
  StaffPasswordResetResult,
  StaffUser,
  UpdateBranchRequest,
  UpdateStaffUserRequest,
} from "@/shared/types/admin";
import type {
  BranchAnalyticsRange,
  BranchAnalyticsSummary,
  BranchAttention,
  PlatformMetrics,
  RestaurantActivity,
  RestaurantAttention,
  RestaurantDetail,
  RestaurantFeeSummary,
  RestaurantPlatformFee,
  RestaurantStatus,
  RestaurantSummary,
  UpdateRestaurantRequest,
} from "@/shared/types/analytics";

export type ListRestaurantsParams = {
  q?: string;
  status?: RestaurantStatus;
  limit?: number;
};

export type RestaurantsPage = {
  items: RestaurantSummary[];
  total: number;
};

export type PlatformStaffAccessResetRequest = {
  reason: string;
  confirmEmail: string;
};

export type PlatformStaffAccessResetResult = {
  staffUserId: string;
  email: string;
  temporaryPassword: string;
};

export const RESTAURANTS_PAGE_LIMIT = 200;

export const adminApi = {
  async listRestaurants(
    token: string,
    { q, status, limit = RESTAURANTS_PAGE_LIMIT }: ListRestaurantsParams = {}
  ): Promise<RestaurantsPage> {
    const search = new URLSearchParams({ limit: String(limit) });
    const query = q?.trim();

    if (query) {
      search.set("q", query);
    }

    if (status) {
      search.set("status", status);
    }

    const response = await apiRequest<RestaurantSummary[] | RestaurantsPage>(
      `/restaurants?${search.toString()}`,
      { token }
    );

    return Array.isArray(response)
      ? { items: response, total: response.length }
      : response;
  },
  getRestaurantDetail(token: string, restaurantId: string) {
    return apiRequest<RestaurantDetail>(`/restaurants/${restaurantId}`, {
      token,
    });
  },
  getRestaurantAttention(token: string, restaurantId: string) {
    return apiRequest<RestaurantAttention>(
      `/restaurants/${encodeURIComponent(restaurantId)}/attention`,
      { token }
    );
  },
  getRestaurantActivity(token: string, restaurantId: string, limit = 10) {
    return apiRequest<RestaurantActivity>(
      `/restaurants/${encodeURIComponent(restaurantId)}/activity?limit=${limit}`,
      { token }
    );
  },
  getRestaurantFeeSummary(token: string, restaurantId: string) {
    return apiRequest<RestaurantFeeSummary>(
      `/restaurants/${encodeURIComponent(restaurantId)}/fee-summary`,
      { token }
    );
  },
  setRestaurantPlatformFee(
    token: string,
    restaurantId: string,
    payload: { feeBps: number; reason: string; effectiveMonth: string }
  ) {
    return apiRequest<RestaurantPlatformFee>(
      `/restaurants/${encodeURIComponent(restaurantId)}/platform-fee`,
      { method: "PUT", token, body: payload }
    );
  },
  updateRestaurant(
    token: string,
    restaurantId: string,
    payload: UpdateRestaurantRequest
  ) {
    return apiRequest<RestaurantSummary>(`/restaurants/${restaurantId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  updateStaff(
    token: string,
    staffUserId: string,
    payload: UpdateStaffUserRequest
  ) {
    return apiRequest<StaffUser>(`/staff/${staffUserId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  resetStaffPassword(token: string, staffUserId: string) {
    return apiRequest<StaffPasswordResetResult>(
      `/staff/${staffUserId}/password`,
      { method: "POST", token, body: {} }
    );
  },
  resetStaffAccessAsPlatform(
    token: string,
    restaurantId: string,
    staffUserId: string,
    payload: PlatformStaffAccessResetRequest
  ) {
    return apiRequest<PlatformStaffAccessResetResult>(
      `/restaurants/${encodeURIComponent(restaurantId)}/staff/${encodeURIComponent(staffUserId)}/password-reset`,
      { method: "POST", token, body: payload }
    );
  },
  resetStaffPin(token: string, staffUserId: string) {
    return apiRequest<void>(`/staff/${staffUserId}/pin`, {
      method: "DELETE",
      token,
    });
  },
  getPlatformMetrics(token: string) {
    return apiRequest<PlatformMetrics>("/restaurants/platform-metrics", {
      token,
    });
  },
  getBranchAttention(token: string, branchId: string) {
    return apiRequest<BranchAttention>(
      `/analytics/branches/${branchId}/attention`,
      { token }
    );
  },
  getBranchAnalytics(
    token: string,
    branchId: string,
    range?: BranchAnalyticsRange
  ) {
    const query = range
      ? `?from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`
      : "";
    return apiRequest<BranchAnalyticsSummary>(
      `/analytics/branches/${branchId}/summary${query}`,
      {
        token,
      }
    );
  },
  bootstrapRestaurant(token: string, payload: RestaurantBootstrapRequest) {
    return apiRequest<RestaurantBootstrapResponse>("/restaurants/bootstrap", {
      method: "POST",
      token,
      body: payload,
    });
  },
  createBranch(token: string, payload: CreateBranchRequest) {
    return apiRequest<CreateBranchResponse>("/branches", {
      method: "POST",
      token,
      body: payload,
    });
  },
  listBranches(token: string) {
    return apiRequest<BranchSummary[]>("/branches", {
      token,
    });
  },
  updateBranch(token: string, branchId: string, payload: UpdateBranchRequest) {
    return apiRequest<BranchSummary>(`/branches/${branchId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  listStaff(token: string) {
    return apiRequest<StaffUser[]>("/staff", {
      token,
    });
  },
  createStaff(token: string, payload: CreateStaffUserRequest) {
    return apiRequest<StaffUser>("/staff", {
      method: "POST",
      token,
      body: payload,
    });
  },
};
