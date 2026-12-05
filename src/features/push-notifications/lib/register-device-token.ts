import { apiRequest, ApiError } from "@/shared/api/http-client";
import {
  deviceTokensApi,
  type DevicePlatform,
} from "@/shared/api/device-tokens-api";

function isLocaleRejection(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 400 &&
    `${error.message} ${JSON.stringify(error.details ?? "")}`.includes("locale")
  );
}

export async function registerDeviceToken(
  token: string,
  fcmToken: string,
  platform: DevicePlatform,
  locale: string
): Promise<void> {
  try {
    await apiRequest<void>("/notifications/device-tokens", {
      method: "POST",
      token,
      body: { fcmToken, platform, locale },
    });
  } catch (error) {
    if (!isLocaleRejection(error)) {
      throw error;
    }

    await deviceTokensApi.register(token, fcmToken, platform);
  }
}
