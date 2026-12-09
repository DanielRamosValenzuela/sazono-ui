import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError, viewAsReadOnlyError } from "@/shared/api/http-client";
import { isViewAsTab } from "@/shared/lib/view-as";

const ACCESS_REFRESH_MIN_GAP_MS = 30_000;

let lastAccessRefreshAt = 0;

function refreshSessionOnForbidden(
  queryClient: QueryClient,
  error: unknown,
  queryKey?: readonly unknown[],
) {
  if (!(error instanceof ApiError) || error.status !== 403) {
    return;
  }

  if (queryKey?.[0] === "session" || error.code?.startsWith("IMPERSONATION_")) {
    return;
  }

  const now = Date.now();

  if (now - lastAccessRefreshAt < ACCESS_REFRESH_MIN_GAP_MS) {
    return;
  }

  lastAccessRefreshAt = now;
  void queryClient.invalidateQueries({ queryKey: ["session", "me"] });
}

export function createQueryClient() {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) =>
        refreshSessionOnForbidden(client, error, query.queryKey),
    }),
    mutationCache: new MutationCache({
      onMutate: () => {
        if (isViewAsTab()) {
          throw viewAsReadOnlyError();
        }
      },
      onError: (error) => refreshSessionOnForbidden(client, error),
    }),
    defaultOptions: {
      mutations: {
        networkMode: "always",
        retry: false,
      },
      queries: {
        networkMode: "offlineFirst",
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (!(error instanceof ApiError)) {
            return failureCount < 2;
          }

          if (error.status === 0) {
            return failureCount < 1;
          }

          if (
            error.status >= 400 &&
            error.status < 500 &&
            error.status !== 408 &&
            error.status !== 429
          ) {
            return false;
          }

          return failureCount < 2;
        },
      },
    },
  });

  return client;
}
