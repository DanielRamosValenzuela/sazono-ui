import { Capacitor } from "@capacitor/core";
import type { StateStorage } from "zustand/middleware";
import {
  secureKvGet,
  secureKvRemove,
  secureKvSet,
} from "@/shared/lib/native-secure-kv";

const nativeSecureStorage: StateStorage = {
  getItem: (name) => secureKvGet(name),
  setItem: (name, value) => secureKvSet(name, value),
  removeItem: (name) => secureKvRemove(name),
};

const webLocalStorage: StateStorage = {
  getItem: (name) => localStorage.getItem(name),
  setItem: (name, value) => localStorage.setItem(name, value),
  removeItem: (name) => localStorage.removeItem(name),
};

export function resolveSessionStorage(): StateStorage {
  return Capacitor.isNativePlatform() ? nativeSecureStorage : webLocalStorage;
}
