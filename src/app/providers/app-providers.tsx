"use client";

import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { useSessionUserCacheGuard } from "@/features/admin-session/model/use-session-user-cache-guard";
import { ApiError } from "@/shared/api/http-client";
import { ThemeProvider } from "@/shared/lib/theme";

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

  if (queryKey?.[0] === "session") {
    return;
  }

  const now = Date.now();

  if (now - lastAccessRefreshAt < ACCESS_REFRESH_MIN_GAP_MS) {
    return;
  }

  lastAccessRefreshAt = now;
  void queryClient.invalidateQueries({ queryKey: ["session", "me"] });
}

type AppProvidersProps = {
  children: React.ReactNode;
};

export function AppProviders({ children }: AppProvidersProps) {
  const [queryClient] = useState(() => {
    const client: QueryClient = new QueryClient({
      queryCache: new QueryCache({
        onError: (error, query) =>
          refreshSessionOnForbidden(client, error, query.queryKey),
      }),
      mutationCache: new MutationCache({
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
  });

  useSessionUserCacheGuard(queryClient);

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster position="top-right" richColors closeButton />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
