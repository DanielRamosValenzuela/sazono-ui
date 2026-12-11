import { useSyncExternalStore } from "react";

export const SLOW_REQUEST_AFTER_MS = 8_000;

const listeners = new Set<() => void>();
let slowCount = 0;

function emit() {
  listeners.forEach((listener) => listener());
}

export function trackRequest(): () => void {
  let flagged = false;
  const timer = setTimeout(() => {
    flagged = true;
    slowCount += 1;
    emit();
  }, SLOW_REQUEST_AFTER_MS);

  return () => {
    clearTimeout(timer);

    if (flagged) {
      flagged = false;
      slowCount -= 1;
      emit();
    }
  };
}

export function subscribeSlowRequests(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function isServerSlow() {
  return slowCount > 0;
}

export function useServerSlow() {
  return useSyncExternalStore(
    subscribeSlowRequests,
    isServerSlow,
    () => false
  );
}
