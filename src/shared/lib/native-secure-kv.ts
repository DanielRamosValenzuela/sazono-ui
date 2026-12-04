import { Capacitor, registerPlugin } from "@capacitor/core";

type SecureStoragePlugin = {
  get(options: { key: string }): Promise<{ value: string | null }>;
  set(options: { key: string; value: string }): Promise<void>;
  remove(options: { key: string }): Promise<void>;
};

const SecureStorage = registerPlugin<SecureStoragePlugin>("SecureStorage");

export function hasSecureStorage() {
  return (
    Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("SecureStorage")
  );
}

async function loadPreferences() {
  const { Preferences } = await import("@capacitor/preferences");

  return Preferences;
}

export async function secureKvGet(key: string): Promise<string | null> {
  try {
    const preferences = await loadPreferences();

    if (!hasSecureStorage()) {
      return (await preferences.get({ key })).value;
    }

    try {
      const { value } = await SecureStorage.get({ key });

      if (value !== null && value !== undefined) {
        return value;
      }
    } catch {
      return (await preferences.get({ key })).value;
    }

    const legacy = (await preferences.get({ key })).value;

    if (legacy === null) {
      return null;
    }

    try {
      await SecureStorage.set({ key, value: legacy });
      await preferences.remove({ key });
    } catch {}

    return legacy;
  } catch {
    return null;
  }
}

export async function secureKvSet(key: string, value: string): Promise<void> {
  const preferences = await loadPreferences();

  if (!hasSecureStorage()) {
    await preferences.set({ key, value });

    return;
  }

  try {
    await SecureStorage.set({ key, value });
  } catch {
    console.warn("[secure-kv] fallback");
    await SecureStorage.remove({ key }).catch(() => undefined);
    await preferences.set({ key, value });

    return;
  }

  await preferences.remove({ key }).catch(() => undefined);
}

export async function secureKvRemove(key: string): Promise<void> {
  const preferences = await loadPreferences();

  if (hasSecureStorage()) {
    await SecureStorage.remove({ key }).catch(() => undefined);
  }

  await preferences.remove({ key });
}
