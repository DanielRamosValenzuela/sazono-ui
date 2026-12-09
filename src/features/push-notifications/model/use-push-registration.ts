"use client";

import { useEffect, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import type { PushNotificationSchema } from "@capacitor/push-notifications";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  deviceTokensApi,
  type DevicePlatform,
} from "@/shared/api/device-tokens-api";
import { registerDeviceToken } from "../lib/register-device-token";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import { ApiError } from "@/shared/api/http-client";
import { isViewAsTab } from "@/shared/lib/view-as";
import { useRouter } from "@/i18n/navigation";
import { requestOpenAlerts } from "@/features/staff-alerts/model/alerts-open-request";
import { getPulseApplier } from "@/features/staff-alerts/model/pulse-topics";
import {
  isPushSoundEnabled,
  setCurrentFcmToken,
  setPushPermission,
  setPushSoundEnabled,
} from "./device-token-registry";

let nextLocalNotificationId = 1;

function resolveNotificationText(notification: PushNotificationSchema) {
  const title = notification.title ?? notification.data?.title ?? "Sazono";
  const body = notification.body ?? notification.data?.body ?? "";

  return { title, body };
}

function invalidateForPush(queryClient: QueryClient, type: unknown) {
  const applier = getPulseApplier(queryClient);

  if (type === "order.created") {
    applier.push(["kitchen", "floor"]);
  } else if (type === "station-ticket.ready" || type === "table-assistance.requested") {
    applier.push(["floor"]);
  } else if (type === "staff-alert.created") {
    applier.push(["alerts"]);
  }
}

function resolveNotificationRoute(type: unknown) {
  if (type === "order.created") {
    return "/staff/kitchen";
  }
  if (type === "station-ticket.ready" || type === "table-assistance.requested") {
    return "/staff";
  }
  return null;
}

export function usePushRegistration() {
  const t = useTranslations("KitchenBoard");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const router = useRouter();
  const tRef = useRef(t);
  const queryClientRef = useRef(queryClient);
  const routerRef = useRef(router);
  const accessToken = useAdminSessionStore((state) => state.accessToken);
  const staffProfileId = useAdminSessionStore((state) =>
    state.user?.profileType === "staff" ? state.user.profileId : null
  );

  const accessTokenRef = useRef(accessToken);
  const staffProfileIdRef = useRef(staffProfileId);
  const fcmTokenRef = useRef<string | null>(null);
  const registeredKeyRef = useRef<string | null>(null);
  const localeRef = useRef(locale);

  const registerDeviceTokenIfPending = () => {
    const currentAccessToken = accessTokenRef.current;
    const currentStaffProfileId = staffProfileIdRef.current;
    const currentFcmToken = fcmTokenRef.current;

    if (
      isViewAsTab() ||
      !currentAccessToken ||
      !currentFcmToken ||
      !currentStaffProfileId
    ) {
      return;
    }

    const registrationKey = `${currentStaffProfileId}:${currentFcmToken}:${localeRef.current}`;

    if (registeredKeyRef.current === registrationKey) {
      return;
    }

    registeredKeyRef.current = registrationKey;

    void registerDeviceToken(
      currentAccessToken,
      currentFcmToken,
      Capacitor.getPlatform() as DevicePlatform,
      localeRef.current
    )
      .then(() => deviceTokensApi.getSound(currentAccessToken, currentFcmToken))
      .then((preference) => setPushSoundEnabled(preference.soundEnabled))
      .catch((error) => {
        registeredKeyRef.current = null;
        if (error instanceof ApiError && error.status === 401) {
          return;
        }
        console.error("[push] device token registration error:", error);
      });
  };

  useEffect(() => {
    tRef.current = t;
    queryClientRef.current = queryClient;
    routerRef.current = router;
  }, [t, queryClient, router]);

  const hasStaffProfile = Boolean(staffProfileId);

  useEffect(() => {
    localeRef.current = locale;
    registerDeviceTokenIfPending();
  }, [locale]);

  useEffect(() => {
    const installedPwa =
      !Capacitor.isNativePlatform() &&
      window.matchMedia("(display-mode: standalone)").matches;

    if (!installedPwa) {
      return;
    }

    const refreshOnResume = () => {
      if (document.visibilityState === "visible") {
        void queryClientRef.current.invalidateQueries();
      }
    };

    document.addEventListener("visibilitychange", refreshOnResume);

    return () =>
      document.removeEventListener("visibilitychange", refreshOnResume);
  }, []);

  useEffect(() => {
    accessTokenRef.current = accessToken;
    staffProfileIdRef.current = staffProfileId;

    if (!staffProfileId) {
      registeredKeyRef.current = null;
    }

    registerDeviceTokenIfPending();
  }, [accessToken, staffProfileId]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !hasStaffProfile || isViewAsTab()) {
      return;
    }

    let cleanup: (() => void) | undefined;
    let cancelled = false;

    const setup = async () => {
      const [{ PushNotifications }, { LocalNotifications }] = await Promise.all([
        import("@capacitor/push-notifications"),
        import("@capacitor/local-notifications"),
      ]);

      const openFromNotification = (type: unknown) => {
        invalidateForPush(queryClientRef.current, type);
        if (type === "staff-alert.created") {
          requestOpenAlerts();
          return;
        }
        const route = resolveNotificationRoute(type);
        if (route) {
          routerRef.current.push(route);
        }
      };

      const registrationListener = await PushNotifications.addListener(
        "registration",
        (token) => {
          fcmTokenRef.current = token.value;
          setCurrentFcmToken(token.value);
          if (process.env.NODE_ENV !== "production") {
            toast.success("Push registrado", {
              description: token.value,
              duration: 15000,
            });
          }
          registerDeviceTokenIfPending();
        }
      );

      const registrationErrorListener = await PushNotifications.addListener(
        "registrationError",
        (error) => {
          console.error("[push] registration error:", error);
          toast.error(tRef.current("pushRegistrationError"));
        }
      );

      const receivedListener = await PushNotifications.addListener(
        "pushNotificationReceived",
        (notification) => {
          const pushType = notification.data?.type;

          invalidateForPush(queryClientRef.current, pushType);

          if (pushType === "PRINT_WAKE" || pushType === "order.created") {
            window.dispatchEvent(new CustomEvent("sazono:print-wake"));
          }

          if (pushType === "PRINT_WAKE") {
            return;
          }

          const { title, body } = resolveNotificationText(notification);

          void LocalNotifications.schedule({
            notifications: [
              {
                id: nextLocalNotificationId++,
                title,
                body,
                channelId: isPushSoundEnabled()
                  ? "sazono_alerts"
                  : "sazono_silent",
                extra: notification.data,
              },
            ],
          }).catch((error) => {
            console.error("[push] local notification schedule error:", error);
          });
        }
      );

      const actionListener = await PushNotifications.addListener(
        "pushNotificationActionPerformed",
        (notification) => {
          openFromNotification(notification.notification.data?.type);
        }
      );

      const localActionListener = await LocalNotifications.addListener(
        "localNotificationActionPerformed",
        (event) => {
          openFromNotification(event.notification.extra?.type);
        }
      );

      if (cancelled) {
        registrationListener.remove();
        registrationErrorListener.remove();
        receivedListener.remove();
        actionListener.remove();
        localActionListener.remove();
        return;
      }

      cleanup = () => {
        registrationListener.remove();
        registrationErrorListener.remove();
        receivedListener.remove();
        actionListener.remove();
        localActionListener.remove();
      };

      let permStatus = await PushNotifications.checkPermissions();

      if (permStatus.receive === "prompt") {
        permStatus = await PushNotifications.requestPermissions();
      }

      if (permStatus.receive !== "granted") {
        console.warn("[push] permission not granted:", permStatus.receive);
        setPushPermission("denied");
        return;
      }
      setPushPermission("granted");

      let localPermStatus = await LocalNotifications.checkPermissions();

      if (localPermStatus.display === "prompt") {
        localPermStatus = await LocalNotifications.requestPermissions();
      }

      if (localPermStatus.display !== "granted") {
        setPushPermission("denied");
        console.warn(
          "[push] local notification permission not granted:",
          localPermStatus.display
        );
      }

      if (Capacitor.getPlatform() === "android") {
        try {
          await PushNotifications.createChannel({
            id: "sazono_alerts",
            name: "Avisos con sonido",
            importance: 4,
            vibration: true,
          });
          await PushNotifications.createChannel({
            id: "sazono_silent",
            name: "Avisos silenciosos",
            importance: 2,
            vibration: false,
          });
        } catch (error) {
          console.error("[push] create channel error:", error);
        }
      }

      await PushNotifications.register();
    };

    void setup();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [hasStaffProfile]);
}
