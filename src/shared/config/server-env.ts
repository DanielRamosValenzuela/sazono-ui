function normalizeBaseUrl(value: string) {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

export const serverEnv = {
  get apiBaseUrl() {
    const configured = process.env.API_BASE_URL?.trim();

    if (configured) {
      return normalizeBaseUrl(configured);
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("API_BASE_URL is not configured");
    }

    return "http://localhost:8080/api/v1";
  },
  get proxySecret() {
    return process.env.BACKEND_PROXY_SECRET?.trim() || undefined;
  },
};
