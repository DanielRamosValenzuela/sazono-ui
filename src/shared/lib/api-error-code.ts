import { ApiError } from "@/shared/api/http-client";

export function getApiErrorCode(error: unknown): string | null {
  if (
    error instanceof ApiError &&
    error.details &&
    typeof error.details === "object" &&
    "code" in error.details &&
    typeof (error.details as { code: unknown }).code === "string"
  ) {
    return (error.details as { code: string }).code;
  }

  return null;
}

export function getApiErrorField(error: unknown, field: string): string | null {
  if (
    error instanceof ApiError &&
    error.details &&
    typeof error.details === "object"
  ) {
    const value = (error.details as Record<string, unknown>)[field];

    return typeof value === "string" || typeof value === "number"
      ? String(value)
      : null;
  }

  return null;
}
