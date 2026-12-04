import type { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/api/http-client";

const TRANSFER_QUERY_KEYS = [
  ["floor", "tables"],
  ["floor", "current-session"],
  ["billing", "open-bills"],
  ["billing", "current-bill"],
  ["orders"],
  ["kitchen", "tickets"],
  ["orders", "branch-ready-summary"],
] as const;

export function invalidateTransferQueries(queryClient: QueryClient) {
  return Promise.all(
    TRANSFER_QUERY_KEYS.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey: [...queryKey] }),
    ),
  );
}

export function isRouteMissing(error: unknown) {
  return error instanceof ApiError && error.status === 404 && !error.code;
}

export function errorCode(error: unknown) {
  return error instanceof ApiError ? error.code : null;
}
