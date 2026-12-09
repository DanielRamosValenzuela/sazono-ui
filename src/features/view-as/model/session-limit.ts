import { ApiError } from "@/shared/api/http-client";

const SESSION_LIMIT_CODE = "SUPPORT_SESSION_LIMIT";

export function isSessionLimitError(error: unknown) {
  return error instanceof ApiError && error.code === SESSION_LIMIT_CODE;
}
