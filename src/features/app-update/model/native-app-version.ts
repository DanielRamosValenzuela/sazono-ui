import { Capacitor } from "@capacitor/core";

export type NativeAppVersion = {
  versionName: string;
  versionCode: number;
};

type SazonoNativeBridge = {
  serverUrl?: () => string;
  probe?: (...args: unknown[]) => unknown;
  appVersion?: () => unknown;
};

declare global {
  interface Window {
    SazonoNative?: SazonoNativeBridge;
  }
}

export function parseNativeAppVersion(raw: unknown): NativeAppVersion | null {
  try {
    const value = typeof raw === "string" ? JSON.parse(raw) : raw;

    if (
      typeof value === "object" &&
      value !== null &&
      "versionName" in value &&
      "versionCode" in value &&
      typeof value.versionName === "string" &&
      typeof value.versionCode === "number" &&
      Number.isInteger(value.versionCode) &&
      value.versionCode >= 1
    ) {
      return { versionName: value.versionName, versionCode: value.versionCode };
    }
  } catch {}

  return null;
}

export function readNativeAppVersion(): NativeAppVersion | null {
  if (
    typeof window === "undefined" ||
    !Capacitor.isNativePlatform() ||
    Capacitor.getPlatform() !== "android"
  ) {
    return null;
  }

  const bridge = window.SazonoNative;

  if (!bridge) {
    return null;
  }

  if (typeof bridge.appVersion !== "function") {
    return { versionName: "1.0", versionCode: 1 };
  }

  try {
    return parseNativeAppVersion(bridge.appVersion());
  } catch {
    return null;
  }
}

export function formatAppVersion(version: NativeAppVersion) {
  return `${version.versionName}+${version.versionCode}`;
}
