"use client";

import { useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import { ApiError } from "@/shared/api/http-client";
import { staffAlertsApi } from "@/shared/api/staff-alerts-api";
import { getBranchAccessList } from "@/shared/lib/branch-access";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import { getPulseApplier } from "./pulse-topics";

const SUSPENDED_KEY = "sazono-pulse-suspended-until";
const SUSPEND_MS = 10 * 60_000;
const MIN_GAP_MS = 1500;
const RATE_LIMIT_DEFAULT_MS = 10_000;
const BACKOFF_BASE_MS = 1000;
const BACKOFF_MAX_MS = 30_000;

function backoffMs(failures: number) {
  const base = Math.min(BACKOFF_BASE_MS * 2 ** (failures - 1), BACKOFF_MAX_MS);

  return base / 2 + Math.random() * (base / 2);
}

function readSuspendedUntil() {
  try {
    return Number(window.sessionStorage.getItem(SUSPENDED_KEY)) || 0;
  } catch {
    return 0;
  }
}

function suspendPulse() {
  try {
    window.sessionStorage.setItem(
      SUSPENDED_KEY,
      String(Date.now() + SUSPEND_MS)
    );
  } catch {}
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }

    const done = () => {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = window.setTimeout(done, ms);
    signal.addEventListener("abort", done);
  });
}

export function useBranchPulse({ enabled }: { enabled: boolean }) {
  const queryClient = useQueryClient();
  const user = useAdminSessionStore((state) => state.user);
  const profileId = user?.profileType === "staff" ? user.profileId : null;
  const branchIds = useMemo(
    () =>
      user?.profileType === "staff"
        ? getBranchAccessList(user).map((branch) => branch.branchId)
        : [],
    [user]
  );
  const [branchId] = useRememberedBranch(branchIds);

  useEffect(() => {
    if (!enabled || !branchId || !profileId) {
      return;
    }

    const applier = getPulseApplier(queryClient);
    let generation = 0;
    let controller: AbortController | null = null;
    let cursor: number | undefined;
    let lastStart = 0;

    const run = async (current: number, signal: AbortSignal) => {
      let failures = 0;

      while (current === generation && !signal.aborted) {
        const suspendedFor = readSuspendedUntil() - Date.now();

        if (suspendedFor > 0) {
          await sleep(suspendedFor, signal);
          continue;
        }

        const gap = lastStart + MIN_GAP_MS - Date.now();

        if (gap > 0) {
          await sleep(gap, signal);
        }

        const token = useAdminSessionStore.getState().accessToken;

        if (signal.aborted || !token) {
          return;
        }

        lastStart = Date.now();

        try {
          const response = await staffAlertsApi.waitPulse(
            token,
            { branchId, cursor },
            signal
          );

          if (signal.aborted) {
            return;
          }

          failures = 0;

          if (!response.enabled) {
            suspendPulse();
            continue;
          }

          cursor = response.cursor;

          if (response.changed.length > 0) {
            applier.push(response.changed);
          }
        } catch (error) {
          if (signal.aborted) {
            return;
          }

          if (error instanceof ApiError && error.status === 404) {
            suspendPulse();
          } else if (
            error instanceof ApiError &&
            (error.status === 401 || error.status === 403)
          ) {
            return;
          } else if (error instanceof ApiError && error.status === 429) {
            await sleep(
              error.retryAfter
                ? error.retryAfter * 1000
                : RATE_LIMIT_DEFAULT_MS,
              signal
            );
          } else {
            failures += 1;
            await sleep(backoffMs(failures), signal);
          }
        }
      }
    };

    const stop = () => {
      generation += 1;
      controller?.abort();
      controller = null;
    };

    const start = () => {
      stop();

      if (document.visibilityState !== "visible" || !navigator.onLine) {
        return;
      }

      controller = new AbortController();
      void run(generation, controller.signal);
    };

    document.addEventListener("visibilitychange", start);
    window.addEventListener("online", start);
    window.addEventListener("offline", stop);
    start();

    return () => {
      document.removeEventListener("visibilitychange", start);
      window.removeEventListener("online", start);
      window.removeEventListener("offline", stop);
      stop();
    };
  }, [enabled, branchId, profileId, queryClient]);
}
