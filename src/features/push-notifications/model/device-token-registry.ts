import { useSyncExternalStore } from "react";

const SOUND_STORAGE_KEY = "sazono.pushSoundEnabled";

let currentFcmToken: string | null = null;
let soundEnabled = true;
let soundHydrated = false;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

function hydrateSound() {
  if (soundHydrated || typeof window === "undefined") {
    return;
  }

  soundHydrated = true;

  try {
    soundEnabled = window.localStorage.getItem(SOUND_STORAGE_KEY) !== "false";
  } catch {}
}

export function setCurrentFcmToken(token: string | null) {
  currentFcmToken = token;
  listeners.forEach((listener) => listener());
}

export function getCurrentFcmToken(): string | null {
  return currentFcmToken;
}

export function setPushSoundEnabled(value: boolean) {
  soundHydrated = true;
  soundEnabled = value;

  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(value));
  } catch {}

  listeners.forEach((listener) => listener());
}

export function isPushSoundEnabled(): boolean {
  hydrateSound();
  return soundEnabled;
}

export function useCurrentFcmToken(): string | null {
  return useSyncExternalStore(subscribe, getCurrentFcmToken, () => null);
}

export type PushPermission = "unknown" | "granted" | "denied";

let pushPermission: PushPermission = "unknown";
const permissionListeners = new Set<() => void>();

const subscribePermission = (listener: () => void) => {
  permissionListeners.add(listener);
  return () => {
    permissionListeners.delete(listener);
  };
};

export function setPushPermission(value: PushPermission) {
  pushPermission = value;
  permissionListeners.forEach((listener) => listener());
}

export function usePushPermission(): PushPermission {
  return useSyncExternalStore(
    subscribePermission,
    () => pushPermission,
    () => "unknown"
  );
}

export function usePushSoundEnabled(): boolean {
  return useSyncExternalStore(subscribe, isPushSoundEnabled, () => true);
}
