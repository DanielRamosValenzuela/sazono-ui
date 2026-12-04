import { useSyncExternalStore } from "react";

const STORAGE_KEY = "sazono.keepAwake.floor";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function readSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setFloorKeepAwake(value: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(value));
  } catch {}

  listeners.forEach((listener) => listener());
}

export function useFloorKeepAwake() {
  return useSyncExternalStore(subscribe, readSnapshot, () => false);
}
