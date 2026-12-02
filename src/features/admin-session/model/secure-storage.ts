import { Capacitor } from "@capacitor/core";
import type { StateStorage } from "zustand/middleware";

const nativeSecureStorage: StateStorage = {
  getItem: async (name) => {
    const { Preferences } = await import("@capacitor/preferences");
    const { value } = await Preferences.get({ key: name });
    return value;
  },
  setItem: async (name, value) => {
    const { Preferences } = await import("@capacitor/preferences");
    await Preferences.set({ key: name, value });
  },
  removeItem: async (name) => {
    const { Preferences } = await import("@capacitor/preferences");
    await Preferences.remove({ key: name });
  },
};

const webLocalStorage: StateStorage = {
  getItem: (name) => localStorage.getItem(name),
  setItem: (name, value) => localStorage.setItem(name, value),
  removeItem: (name) => localStorage.removeItem(name),
};

export function resolveSessionStorage(): StateStorage {
  return Capacitor.isNativePlatform() ? nativeSecureStorage : webLocalStorage;
}
