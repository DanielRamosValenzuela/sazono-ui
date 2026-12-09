import { useEffect, useSyncExternalStore } from "react";
import { Capacitor } from "@capacitor/core";
import { secureKvGet, secureKvSet } from "@/shared/lib/native-secure-kv";
import { isViewAsTab } from "@/shared/lib/view-as";

const KEY_PREFIX = "sazono.help";
const cache = new Map<string, string>();
const hydrated = new Set<string>();
const listeners = new Set<() => void>();

type HelpStateUser = string | null | undefined;

export function helpStateKey(userId: string, key: string) {
  return `${KEY_PREFIX}.${userId}.${key}`;
}

export function tourStateKey(tourId: string) {
  return `tour:${tourId}:v1`;
}

function isNative() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeHelpState(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function readHelpState(userId: HelpStateUser, key: string): string | null {
  if (!userId) {
    return null;
  }

  const storageKey = helpStateKey(userId, key);
  const known = cache.get(storageKey);

  if (known !== undefined) {
    return known;
  }

  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

export function writeHelpState(userId: HelpStateUser, key: string, value: string) {
  if (!userId) {
    return;
  }

  const storageKey = helpStateKey(userId, key);

  cache.set(storageKey, value);

  try {
    if (!isViewAsTab()) {
      window.localStorage.setItem(storageKey, value);
    }
  } catch {}

  if (isNative()) {
    void secureKvSet(storageKey, value).catch(() => undefined);
  }

  notify();
}

export function hydrateHelpState(userId: HelpStateUser, key: string) {
  if (!userId || !isNative()) {
    return;
  }

  const storageKey = helpStateKey(userId, key);

  if (hydrated.has(storageKey)) {
    return;
  }

  hydrated.add(storageKey);

  void secureKvGet(storageKey).then((value) => {
    if (value !== null && cache.get(storageKey) !== value) {
      cache.set(storageKey, value);
      notify();
    }
  });
}

export function useHelpState(userId: HelpStateUser, key: string): string | null {
  useEffect(() => {
    hydrateHelpState(userId, key);
  }, [userId, key]);

  return useSyncExternalStore(
    subscribeHelpState,
    () => readHelpState(userId, key),
    () => null,
  );
}

export type TourOutcome = "completed" | "skipped";

export function readTourOutcome(userId: HelpStateUser, tourId: string): TourOutcome | null {
  const value = readHelpState(userId, tourStateKey(tourId));

  return value === "completed" || value === "skipped" ? value : null;
}

export function markTourOutcome(
  userId: HelpStateUser,
  tourId: string,
  outcome: TourOutcome,
) {
  writeHelpState(userId, tourStateKey(tourId), outcome);
}

export function useTourOutcome(userId: HelpStateUser, tourId: string): TourOutcome | null {
  const value = useHelpState(userId, tourStateKey(tourId));

  return value === "completed" || value === "skipped" ? value : null;
}
