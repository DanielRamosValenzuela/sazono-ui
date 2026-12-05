import { apiRequest, ApiError } from "@/shared/api/http-client";
import { newIdempotencyKey } from "@/shared/lib/idempotency";
import type {
  ImportViewsResponse,
  SavedViewBody,
  SavedViewsResponse,
  SaveViewResponse,
} from "@/shared/types/reports";

const REPORT_VIEWS_UNAVAILABLE = "REPORT_VIEWS_UNAVAILABLE";

function base(branchId: string) {
  return `/reports/branches/${branchId}/saved-views`;
}

function idempotent() {
  return { "Idempotency-Key": newIdempotencyKey() };
}

export function isLegacySavedViewsError(error: unknown) {
  return (
    error instanceof ApiError &&
    (error.status === 404 ||
      (error.status === 503 && error.code === REPORT_VIEWS_UNAVAILABLE))
  );
}

export const savedViewsApi = {
  list(token: string, branchId: string) {
    return apiRequest<SavedViewsResponse>(base(branchId), { token });
  },
  save(token: string, branchId: string, body: SavedViewBody) {
    return apiRequest<SaveViewResponse>(base(branchId), {
      token,
      method: "POST",
      body,
      headers: idempotent(),
    });
  },
  importViews(token: string, branchId: string, views: SavedViewBody[]) {
    return apiRequest<ImportViewsResponse>(`${base(branchId)}/import`, {
      token,
      method: "POST",
      body: { views },
      headers: idempotent(),
    });
  },
  remove(token: string, branchId: string, viewId: string) {
    return apiRequest<void>(`${base(branchId)}/${viewId}`, {
      token,
      method: "DELETE",
      headers: idempotent(),
    });
  },
};
