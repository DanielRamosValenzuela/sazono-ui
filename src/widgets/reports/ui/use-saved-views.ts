"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { ApiError } from "@/shared/api/http-client";
import { retryReportRequest } from "@/shared/api/reports-api";
import {
  isLegacySavedViewsError,
  savedViewsApi,
} from "@/shared/api/saved-views-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import type {
  ReportFilters,
  ReportSort,
  ReportViewTab,
  SavedViewBody,
} from "@/shared/types/reports";
import {
  MAX_SAVED_VIEWS,
  clearLocalSavedViews,
  loadSavedViews,
  persistSavedViews,
  recordToView,
  toImportPayload,
  type SavedView,
} from "./report-filters";

type Migration = { imported: number; total: number };

type ViewsData = {
  views: SavedView[];
  limit: number;
  migration?: Migration;
};

type SaveInput = {
  name: string;
  tab: ReportViewTab | null;
  filters: ReportFilters;
  sort: ReportSort;
};

const STALE_TIME_MS = 5 * 60_000;
const importRejected = new Set<string>();

function createId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function sameName(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function upsertView(views: SavedView[], view: SavedView) {
  const rest = views.filter(
    (entry) => entry.id !== view.id && !sameName(entry.name, view.name),
  );

  return [view, ...rest];
}

function shouldRetry(failureCount: number, error: Error) {
  return (
    !isLegacySavedViewsError(error) && retryReportRequest(failureCount, error)
  );
}

export function useSavedViews({
  branchId,
  enabled,
}: {
  branchId: string;
  enabled: boolean;
}) {
  const t = useTranslations("ReportsSavedViews");
  const session = useAdminSession();
  const queryClient = useQueryClient();
  const token = session.accessToken ?? null;
  const profileId = session.user?.profileId ?? null;
  const queryKey = useMemo(
    () => ["reports", "saved-views", branchId, profileId] as const,
    [branchId, profileId],
  );
  const pendingDeletes = useRef(new Map<string, Promise<unknown>>());
  const [, setDeviceVersion] = useState(0);

  const query = useQuery<ViewsData>({
    queryKey,
    enabled: enabled && Boolean(token) && Boolean(profileId),
    staleTime: STALE_TIME_MS,
    retry: shouldRetry,
    queryFn: async () => {
      const rawLocal = loadSavedViews(branchId);
      const local = toImportPayload(rawLocal);
      const importKey = `${profileId}:${branchId}`;

      if (rawLocal.length > 0 && local.length === 0) {
        clearLocalSavedViews(branchId);
      }

      if (local.length > 0 && !importRejected.has(importKey)) {
        try {
          const result = await savedViewsApi.importViews(
            token!,
            branchId,
            local,
          );

          clearLocalSavedViews(branchId);

          return {
            views: result.views.map(recordToView),
            limit: result.limit,
            migration: { imported: result.imported, total: local.length },
          };
        } catch (error) {
          const isClientRejection =
            error instanceof ApiError &&
            error.status >= 400 &&
            error.status < 500 &&
            !isLegacySavedViewsError(error);

          if (!isClientRejection) {
            throw error;
          }

          importRejected.add(importKey);
        }
      }

      const result = await savedViewsApi.list(token!, branchId);

      return { views: result.views.map(recordToView), limit: result.limit };
    },
  });

  const mode: "server" | "device" = isLegacySavedViewsError(query.error)
    ? "device"
    : "server";

  const deviceViews = mode === "device" ? loadSavedViews(branchId) : [];

  const migration = query.data?.migration;

  useEffect(() => {
    if (!migration) {
      return;
    }

    toast.success(
      migration.imported < migration.total
        ? t("views.migratedPartial", {
            imported: migration.imported,
            total: migration.total,
          })
        : t("views.migrated", { count: migration.imported }),
    );
    queryClient.setQueryData<ViewsData>(queryKey, (current) =>
      current ? { ...current, migration: undefined } : current,
    );
  }, [migration, queryClient, queryKey, t]);

  const saveMutation = useMutation({
    mutationFn: (body: SavedViewBody) =>
      savedViewsApi.save(token!, branchId, body),
    onSuccess: ({ view }) => {
      queryClient.setQueryData<ViewsData>(queryKey, (current) =>
        current
          ? {
              ...current,
              views: upsertView(current.views, recordToView(view)),
            }
          : current,
      );
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("views.saveError")));
    },
  });

  const serverViews = query.data?.views ?? [];
  const views = mode === "device" ? deviceViews : serverViews;
  const limit =
    mode === "device"
      ? MAX_SAVED_VIEWS
      : (query.data?.limit ?? MAX_SAVED_VIEWS);

  const saveDevice = (input: SaveInput) => {
    const existing = deviceViews.find((view) =>
      sameName(view.name, input.name),
    );
    const entry: SavedView = {
      id: existing?.id ?? createId(),
      name: input.name,
      filters: input.filters,
      sort: input.sort,
    };

    persistSavedViews(
      branchId,
      existing
        ? deviceViews.map((view) => (view.id === existing.id ? entry : view))
        : [entry, ...deviceViews],
    );
    setDeviceVersion((value) => value + 1);

    return { replaced: Boolean(existing), name: input.name };
  };

  const save = async (input: SaveInput) => {
    const name = input.name.trim();

    if (mode === "device") {
      return saveDevice({ ...input, name });
    }

    try {
      const result = await saveMutation.mutateAsync({ ...input, name });

      return { replaced: result.replaced, name: result.view.name };
    } catch {
      return null;
    }
  };

  const remove = async (view: SavedView) => {
    if (mode === "device") {
      persistSavedViews(
        branchId,
        deviceViews.filter((entry) => entry.id !== view.id),
      );
      setDeviceVersion((value) => value + 1);

      return;
    }

    const previous = queryClient.getQueryData<ViewsData>(queryKey);
    const index =
      previous?.views.findIndex((entry) => entry.id === view.id) ?? -1;

    queryClient.setQueryData<ViewsData>(queryKey, (current) =>
      current
        ? {
            ...current,
            views: current.views.filter((entry) => entry.id !== view.id),
          }
        : current,
    );

    const request = savedViewsApi
      .remove(token!, branchId, view.id)
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) {
          return;
        }

        queryClient.setQueryData<ViewsData>(queryKey, (current) => {
          if (!current || current.views.some((entry) => entry.id === view.id)) {
            return current;
          }

          const next = [...current.views];

          next.splice(Math.max(0, Math.min(index, next.length)), 0, view);

          return { ...current, views: next };
        });
        toast.error(apiErrorMessage(error, t("views.deleteError")));
      })
      .finally(() => {
        pendingDeletes.current.delete(view.id);
      });

    pendingDeletes.current.set(view.id, request);
    await request;
  };

  const restore = async (view: SavedView) => {
    if (mode === "device") {
      const current = loadSavedViews(branchId);

      if (current.some((entry) => entry.id === view.id)) {
        return;
      }

      persistSavedViews(branchId, [view, ...current]);
      setDeviceVersion((value) => value + 1);

      return;
    }

    await pendingDeletes.current.get(view.id);
    await save({
      name: view.name,
      tab: view.tab ?? null,
      filters: view.filters,
      sort: view.sort,
    });
  };

  return {
    mode,
    views,
    limit,
    isPending: mode === "server" && query.isPending && !query.isError,
    isError: mode === "server" && query.isError,
    refetch: () => void query.refetch(),
    save,
    remove,
    restore,
    isSaving: saveMutation.isPending,
  };
}
