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

export function invalidateTransferQueries(
  queryClient: QueryClient,
  freedTableId?: string,
) {
  return Promise.all(
    TRANSFER_QUERY_KEYS.map((queryKey) =>
      queryClient.invalidateQueries({
        queryKey: [...queryKey],
        predicate: (query) =>
          !freedTableId ||
          query.queryKey[1] !== "current-session" ||
          query.queryKey[2] !== freedTableId,
      }),
    ),
  );
}

export function isRouteMissing(error: unknown) {
  return (
    error instanceof ApiError &&
    error.status === 404 &&
    (!error.code ||
      (error.code === "NOT_FOUND" && error.message.startsWith("Cannot POST")))
  );
}

export function errorCode(error: unknown) {
  return error instanceof ApiError ? error.code : null;
}
