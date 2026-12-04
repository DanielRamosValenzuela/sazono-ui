import type { NativeAppVersion } from "./native-app-version";

export function isAppUpdateRequired(
  version: NativeAppVersion | null,
  config: { minVersionCode: number } | null | undefined,
): boolean {
  return (
    version !== null &&
    config !== null &&
    config !== undefined &&
    Number.isFinite(config.minVersionCode) &&
    config.minVersionCode > 0 &&
    version.versionCode < config.minVersionCode
  );
}
