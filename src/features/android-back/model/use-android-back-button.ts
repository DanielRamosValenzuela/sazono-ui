"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Capacitor,
  registerPlugin,
  type PluginListenerHandle,
} from "@capacitor/core";
import { usePathname, useRouter } from "@/i18n/navigation";

type BackButtonEvent = { canGoBack: boolean };
type AppStateEvent = { isActive: boolean };

interface AppPlugin {
  addListener(
    eventName: "backButton",
    listener: (event: BackButtonEvent) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: "appStateChange",
    listener: (event: AppStateEvent) => void,
  ): Promise<PluginListenerHandle>;
  minimizeApp(): Promise<void>;
}

const NativeApp = registerPlugin<AppPlugin>("App");

const ANDROID_BACK_EVENT = "sazono:android-back";
const ROOT_PATHS = ["/staff", "/admin"];
const OVERLAY_SELECTOR = '[role="dialog"],[role="alertdialog"]';
const RESUME_REFETCH_AFTER_MS = 20_000;

function closeTopOverlay() {
  const overlays = document.querySelectorAll<HTMLElement>(OVERLAY_SELECTOR);
  const top = overlays.item(overlays.length - 1);

  if (!top) {
    return false;
  }

  top.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Escape",
      code: "Escape",
      bubbles: true,
      cancelable: true,
    }),
  );

  return true;
}

export function useAndroidBackButton() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathnameRef = useRef(pathname);
  const routerRef = useRef(router);

  useEffect(() => {
    pathnameRef.current = pathname;
    routerRef.current = router;
  }, [pathname, router]);

  useEffect(() => {
    const onNativePlatform = Capacitor.isNativePlatform();
    const pluginAvailable =
      onNativePlatform && Capacitor.isPluginAvailable("App");
    let hiddenAt: number | null = null;

    const handleBack = (canGoBack: boolean) => {
      if (closeTopOverlay()) {
        return true;
      }

      if (ROOT_PATHS.includes(pathnameRef.current)) {
        return false;
      }

      if (canGoBack) {
        window.history.back();
        return true;
      }

      routerRef.current.replace(
        pathnameRef.current.startsWith("/admin") ? "/admin" : "/staff",
      );
      return true;
    };

    const onAndroidBack = (event: Event) => {
      if (handleBack(window.history.length > 1)) {
        event.preventDefault();
      }
    };

    const onResume = () => {
      if (
        hiddenAt !== null &&
        Date.now() - hiddenAt >= RESUME_REFETCH_AFTER_MS
      ) {
        void queryClient.invalidateQueries({ refetchType: "active" });
      }
      hiddenAt = null;
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
      } else {
        onResume();
      }
    };

    window.addEventListener(ANDROID_BACK_EVENT, onAndroidBack);

    if (onNativePlatform) {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    const handles: PluginListenerHandle[] = [];
    let cancelled = false;

    const track = (promise: Promise<PluginListenerHandle>) => {
      promise
        .then((listener) => {
          if (cancelled) {
            void listener.remove();
            return;
          }
          handles.push(listener);
        })
        .catch(() => undefined);
    };

    if (pluginAvailable) {
      track(
        NativeApp.addListener("backButton", ({ canGoBack }) => {
          if (!handleBack(canGoBack)) {
            void NativeApp.minimizeApp().catch(() => undefined);
          }
        }),
      );
      track(
        NativeApp.addListener("appStateChange", ({ isActive }) => {
          if (!isActive) {
            hiddenAt = Date.now();
          } else {
            onResume();
          }
        }),
      );
    }

    return () => {
      cancelled = true;
      window.removeEventListener(ANDROID_BACK_EVENT, onAndroidBack);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      handles.forEach((handle) => void handle.remove());
    };
  }, [queryClient]);
}
