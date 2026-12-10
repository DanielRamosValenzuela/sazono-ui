import { envValue } from "@/shared/config/env-value";

function normalizeBaseUrl(value: string) {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

const DEV_HTTP_HOSTS = new Set(["localhost", "127.0.0.1", "10.0.2.2"]);

export function assertSafeApiBaseUrl(value: string, nodeEnv: string | undefined) {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error("API_BASE_URL is not a valid URL");
  }

  if (url.protocol === "https:") {
    return;
  }

  if (
    url.protocol === "http:" &&
    nodeEnv !== "production" &&
    DEV_HTTP_HOSTS.has(url.hostname)
  ) {
    return;
  }

  throw new Error(
    nodeEnv === "production"
      ? "API_BASE_URL must use https in production"
      : "API_BASE_URL must use https (http is only allowed for localhost, 127.0.0.1 and 10.0.2.2)"
  );
}

export const serverEnv = {
  get apiBaseUrl() {
    const configured = envValue(process.env.API_BASE_URL);

    if (configured) {
      assertSafeApiBaseUrl(configured, process.env.NODE_ENV);

      return normalizeBaseUrl(configured);
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("API_BASE_URL is not configured");
    }

    return "http://localhost:8080/api/v1";
  },
  get proxySecret() {
    return envValue(process.env.BACKEND_PROXY_SECRET);
  },
};
