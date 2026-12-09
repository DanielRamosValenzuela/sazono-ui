import { Capacitor } from "@capacitor/core";
import type { StateStorage } from "zustand/middleware";
import {
  secureKvGet,
  secureKvRemove,
  secureKvSet,
} from "@/shared/lib/native-secure-kv";
import { isViewAsTab, VIEW_AS_SESSION_KEY } from "@/shared/lib/view-as";
import { consumeViewAsHandoff } from "@/shared/lib/view-as-handoff";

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

const viewAsTabStorage: StateStorage = {
  getItem: () => sessionStorage.getItem(VIEW_AS_SESSION_KEY),
  setItem: (_name, value) => sessionStorage.setItem(VIEW_AS_SESSION_KEY, value),
  removeItem: () => sessionStorage.removeItem(VIEW_AS_SESSION_KEY),
};

export function resolveSessionStorage(): StateStorage {
  consumeViewAsHandoff();

  if (isViewAsTab()) {
    return viewAsTabStorage;
  }

  return Capacitor.isNativePlatform() ? nativeSecureStorage : webLocalStorage;
}
