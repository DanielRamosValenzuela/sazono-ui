"use client";

import { useEffect, useRef } from "react";
import {
  Capacitor,
  registerPlugin,
  type PluginListenerHandle,
} from "@capacitor/core";
import { usePathname, useRouter } from "@/i18n/navigation";

type BackButtonEvent = { canGoBack: boolean };

interface AppPlugin {
  addListener(
    eventName: "backButton",
    listener: (event: BackButtonEvent) => void
  ): Promise<PluginListenerHandle>;
  minimizeApp(): Promise<void>;
}

const NativeApp = registerPlugin<AppPlugin>("App");

const ROOT_PATHS = ["/staff", "/admin"];
const OVERLAY_SELECTOR = '[role="dialog"],[role="alertdialog"]';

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
    })
  );

  return true;
}

export function useAndroidBackButton() {
  const pathname = usePathname();
  const router = useRouter();
  const pathnameRef = useRef(pathname);
  const routerRef = useRef(router);

  useEffect(() => {
    pathnameRef.current = pathname;
    routerRef.current = router;
  }, [pathname, router]);

  useEffect(() => {
    if (
      !Capacitor.isNativePlatform() ||
      !Capacitor.isPluginAvailable("App")
    ) {
      return;
    }

    let handle: PluginListenerHandle | undefined;
    let cancelled = false;

    NativeApp.addListener("backButton", ({ canGoBack }) => {
      if (closeTopOverlay()) {
        return;
      }

      if (ROOT_PATHS.includes(pathnameRef.current)) {
        void NativeApp.minimizeApp().catch(() => undefined);
        return;
      }

      if (canGoBack) {
        window.history.back();
        return;
      }

      routerRef.current.replace(
        pathnameRef.current.startsWith("/admin") ? "/admin" : "/staff"
      );
    })
      .then((listener) => {
        if (cancelled) {
          void listener.remove();
          return;
        }
        handle = listener;
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      void handle?.remove();
    };
  }, []);
}
