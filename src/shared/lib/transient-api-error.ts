import { ApiError } from "@/shared/api/http-client";

export function isTransientApiError(error: unknown) {
  if (!(error instanceof ApiError)) {
    return true;
  }

  return (
    error.status === 0 ||
    error.status === 408 ||
    error.status === 429 ||
    error.status >= 500
  );
}
