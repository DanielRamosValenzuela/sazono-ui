import { envValue } from "@/shared/config/env-value";

function normalizeBaseUrl(value: string) {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

export const serverEnv = {
  get apiBaseUrl() {
    const configured = envValue(process.env.API_BASE_URL);

    if (configured) {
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
