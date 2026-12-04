"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { EscposPrinter } from "./escpos-printer";

let holders = 0;
let sentinel: WakeLockSentinel | null = null;

function isNative() {
  return (
    Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("EscposPrinter")
  );
}

export function isKeepAwakeSupported() {
  return isNative() || (typeof navigator !== "undefined" && "wakeLock" in navigator);
}

async function requestWebLock() {
  if (holders === 0 || sentinel || !("wakeLock" in navigator)) {
    return;
  }

  try {
    const lock = await navigator.wakeLock.request("screen");

    if (holders === 0 || sentinel) {
      void lock.release();
      return;
    }
    sentinel = lock;
    lock.addEventListener("release", () => {
      if (sentinel === lock) {
        sentinel = null;
      }
    });
  } catch {
    sentinel = null;
  }
}

function onVisible() {
  if (document.visibilityState === "visible") {
    void requestWebLock();
  }
}

export function acquireKeepAwake() {
  holders += 1;

  if (holders === 1) {
    if (isNative()) {
      void EscposPrinter.keepAwake({ enabled: true }).catch(() => undefined);
    } else {
      document.addEventListener("visibilitychange", onVisible);
      void requestWebLock();
    }
  }

  let released = false;

  return () => {
    if (released) {
      return;
    }
    released = true;
    holders -= 1;

    if (holders === 0) {
      if (isNative()) {
        void EscposPrinter.keepAwake({ enabled: false }).catch(() => undefined);
      } else {
        document.removeEventListener("visibilitychange", onVisible);
        void sentinel?.release().catch(() => undefined);
        sentinel = null;
      }
    }
  };
}

export function useKeepAwake(enabled: boolean) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    return acquireKeepAwake();
  }, [enabled]);
}
