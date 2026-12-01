import { ApiError } from "@/shared/api/http-client";

type PolledQuery = { state: { error: unknown } };

export function pollInterval(intervalMs: number) {
  return (query: PolledQuery): number | false =>
    query.state.error instanceof ApiError && query.state.error.status === 403
      ? false
      : intervalMs;
}
