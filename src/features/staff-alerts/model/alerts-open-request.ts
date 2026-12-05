import { useSyncExternalStore } from "react";

let pending = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function requestOpenAlerts() {
  pending = true;
  notify();
}

export function consumeOpenRequest() {
  if (!pending) {
    return false;
  }

  pending = false;
  notify();

  return true;
}

export function useOpenAlertsRequested() {
  return useSyncExternalStore(
    subscribe,
    () => pending,
    () => false
  );
}
