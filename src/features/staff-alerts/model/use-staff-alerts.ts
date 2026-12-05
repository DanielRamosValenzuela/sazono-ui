"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import { isPushSoundEnabled } from "@/features/push-notifications/model/device-token-registry";
import { ApiError } from "@/shared/api/http-client";
import { staffAlertsApi } from "@/shared/api/staff-alerts-api";
import { playChime, unlockChime } from "@/shared/lib/chime";
import { useRoleLabel } from "@/shared/lib/role-label";
import type { StaffAlert } from "@/shared/types/staff-alerts";
import { requestOpenAlerts } from "./alerts-open-request";

const REFRESH_MS = 60_000;
const UNAVAILABLE_REFRESH_MS = 300_000;
const VIBRATION_PATTERN = [200, 100, 200];
const SEEN_EVENT = "sazono-alerts-seen-change";

function seenStorageKey(profileId: string, branchId: string) {
  return `sazono-alerts-seen:${profileId}:${branchId}`;
}

function readSeen(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSeen(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {}

  window.dispatchEvent(new Event(SEEN_EVENT));
}

function subscribeSeen(onChange: () => void) {
  window.addEventListener(SEEN_EVENT, onChange);
  window.addEventListener("storage", onChange);

  return () => {
    window.removeEventListener(SEEN_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function toMs(value: string | null) {
  if (value === null) {
    return null;
  }

  return value === "0" ? 0 : Date.parse(value) || 0;
}

function latestOf(alerts: StaffAlert[]) {
  return alerts.reduce<StaffAlert | undefined>(
    (max, alert) =>
      !max || Date.parse(alert.createdAt) > Date.parse(max.createdAt)
        ? alert
        : max,
    undefined
  );
}

function errorStatus(error: unknown) {
  return error instanceof ApiError ? error.status : null;
}

export function useStaffAlerts({
  profileId,
  branchId,
  panelOpen,
}: {
  profileId: string;
  branchId: string;
  panelOpen: boolean;
}) {
  const t = useTranslations("StaffAlerts");
  const roleLabel = useRoleLabel();
  const hasSession = useAdminSessionStore((state) => Boolean(state.accessToken));
  const storageKey = seenStorageKey(profileId, branchId);
  const storedSeen = useSyncExternalStore(
    subscribeSeen,
    () => readSeen(storageKey),
    () => null
  );
  const seenValue = toMs(storedSeen);
  const knownRef = useRef<{ key: string; ids: Set<string> } | null>(null);

  const query = useQuery({
    queryKey: ["staff-alerts", branchId],
    queryFn: () => {
      const token = useAdminSessionStore.getState().accessToken ?? "";

      return staffAlertsApi.list(token, branchId);
    },
    enabled: hasSession && Boolean(branchId),
    retry: false,
    refetchInterval: (current) => {
      const status = errorStatus(current.state.error);

      if (status === 404) {
        return false;
      }

      return status === 503 ? UNAVAILABLE_REFRESH_MS : REFRESH_MS;
    },
    refetchOnWindowFocus: (current) => errorStatus(current.state.error) !== 404,
  });

  const alerts = query.data;
  const available = alerts !== undefined;
  const latest = alerts ? latestOf(alerts) : undefined;
  const latestMs = latest ? Date.parse(latest.createdAt) || 0 : undefined;

  useEffect(() => {
    if (alerts && storedSeen === null) {
      writeSeen(storageKey, latest ? latest.createdAt : "0");
    }
  }, [alerts, storedSeen, storageKey, latest]);

  const markSeen = useCallback(() => {
    if (latest) {
      writeSeen(storageKey, latest.createdAt);
    }
  }, [latest, storageKey]);

  useEffect(() => {
    if (
      panelOpen &&
      latestMs !== undefined &&
      seenValue !== null &&
      latestMs > seenValue
    ) {
      markSeen();
    }
  }, [panelOpen, latestMs, seenValue, markSeen]);

  useEffect(() => {
    if (!alerts) {
      return;
    }

    const known = knownRef.current;

    if (!known || known.key !== storageKey) {
      knownRef.current = {
        key: storageKey,
        ids: new Set(alerts.map((alert) => alert.alertId)),
      };
      return;
    }

    const arrivals = alerts.filter(
      (alert) => !known.ids.has(alert.alertId) && !alert.mine
    );

    for (const alert of alerts) {
      known.ids.add(alert.alertId);
    }

    if (arrivals.length === 0 || panelOpen) {
      return;
    }

    const native = Capacitor.isNativePlatform();

    for (const alert of arrivals.slice(0, 3)) {
      toast(
        t("newAlertToast", {
          name: alert.sender.name,
          role: roleLabel.label(alert.sender.role),
          message: alert.message,
        }),
        {
          duration: 10_000,
          action: { label: t("toastOpen"), onClick: requestOpenAlerts },
        }
      );
    }

    if (!native) {
      navigator.vibrate?.(VIBRATION_PATTERN);

      if (isPushSoundEnabled()) {
        playChime();
      }
    }
  }, [alerts, storageKey, panelOpen, roleLabel, t]);

  useEffect(() => {
    const unlock = () => {
      void unlockChime();
    };

    document.addEventListener("pointerdown", unlock, { once: true });

    return () => document.removeEventListener("pointerdown", unlock);
  }, []);

  const unreadCount =
    alerts && seenValue !== null
      ? alerts.filter(
          (alert) => !alert.mine && Date.parse(alert.createdAt) > seenValue
        ).length
      : 0;

  return {
    alerts: alerts ?? [],
    available,
    isLoading: query.isPending && query.fetchStatus !== "idle",
    isError: query.isError,
    refetch: query.refetch,
    unreadCount,
    seenMs: seenValue,
  };
}
