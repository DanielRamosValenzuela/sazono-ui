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

async function preferencesGet(key: string) {
  const { Preferences } = await import("@capacitor/preferences");

  return (await Preferences.get({ key })).value;
}

async function preferencesSet(key: string, value: string) {
  const { Preferences } = await import("@capacitor/preferences");

  await Preferences.set({ key, value });
}

async function preferencesRemove(key: string) {
  const { Preferences } = await import("@capacitor/preferences");

  await Preferences.remove({ key });
}

export async function secureKvGet(key: string): Promise<string | null> {
  try {
    if (!hasSecureStorage()) {
      return await preferencesGet(key);
    }

    try {
      const { value } = await SecureStorage.get({ key });

      if (value !== null && value !== undefined) {
        return value;
      }
    } catch {
      return await preferencesGet(key);
    }

    const legacy = await preferencesGet(key);

    if (legacy === null) {
      return null;
    }

    try {
      await SecureStorage.set({ key, value: legacy });
      await preferencesRemove(key);
    } catch {}

    return legacy;
  } catch {
    return null;
  }
}

export async function secureKvSet(key: string, value: string): Promise<void> {
  if (!hasSecureStorage()) {
    await preferencesSet(key, value);

    return;
  }

  try {
    await SecureStorage.set({ key, value });
  } catch {
    console.warn("[secure-kv] fallback");
    await SecureStorage.remove({ key }).catch(() => undefined);
    await preferencesSet(key, value);

    return;
  }

  await preferencesRemove(key).catch(() => undefined);
}

export async function secureKvRemove(key: string): Promise<void> {
  if (hasSecureStorage()) {
    await SecureStorage.remove({ key }).catch(() => undefined);
  }

  await preferencesRemove(key);
}
