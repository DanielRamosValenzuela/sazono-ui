import { afterEach, describe, expect, it, vi } from "vitest";
import { assertSafeApiBaseUrl, serverEnv } from "./server-env";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("assertSafeApiBaseUrl", () => {
  it("accepts https in production and in development", () => {
    expect(() =>
      assertSafeApiBaseUrl("https://api.example.com/api/v1", "production")
    ).not.toThrow();
    expect(() =>
      assertSafeApiBaseUrl("https://api.example.com/api/v1", "development")
    ).not.toThrow();
    expect(() =>
      assertSafeApiBaseUrl("https://api.example.com/api/v1", undefined)
    ).not.toThrow();
  });

  it("rejects http in production, even for localhost", () => {
    for (const value of [
      "http://api.example.com/api/v1",
      "http://localhost:8080/api/v1",
      "http://127.0.0.1:8080/api/v1",
      "http://10.0.2.2:8080/api/v1",
    ]) {
      expect(() => assertSafeApiBaseUrl(value, "production"), value).toThrow(
        "API_BASE_URL must use https in production"
      );
    }
  });

  it("accepts http only for localhost, 127.0.0.1 and 10.0.2.2 outside production", () => {
    for (const value of [
      "http://localhost:8080/api/v1",
      "http://127.0.0.1:8080/api/v1",
      "http://10.0.2.2:8080/api/v1",
    ]) {
      expect(() => assertSafeApiBaseUrl(value, "development"), value).not.toThrow();
      expect(() => assertSafeApiBaseUrl(value, "test"), value).not.toThrow();
    }
  });

  it("rejects http for any other host outside production", () => {
    for (const value of [
      "http://api.example.com/api/v1",
      "http://localhost.evil.com/api/v1",
      "http://192.168.1.10:8080/api/v1",
    ]) {
      expect(() => assertSafeApiBaseUrl(value, "development"), value).toThrow(
        "API_BASE_URL must use https"
      );
    }
  });

  it("rejects other schemes and values that are not urls", () => {
    expect(() => assertSafeApiBaseUrl("ftp://api.example.com", "development")).toThrow();
    expect(() => assertSafeApiBaseUrl("//api.example.com/api/v1", "production")).toThrow(
      "API_BASE_URL is not a valid URL"
    );
    expect(() => assertSafeApiBaseUrl("api.example.com/api/v1", "production")).toThrow(
      "API_BASE_URL is not a valid URL"
    );
  });

  it("never echoes the configured value in the error", () => {
    try {
      assertSafeApiBaseUrl("http://user:secret@api.example.com/api/v1", "production");
    } catch (error) {
      expect(String((error as Error).message)).not.toContain("secret");
    }
  });
});

describe("serverEnv.apiBaseUrl", () => {
  it("strips the trailing slash from a valid https url", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("API_BASE_URL", "https://api.example.com/api/v1/");

    expect(serverEnv.apiBaseUrl).toBe("https://api.example.com/api/v1");
  });

  it("throws in production when the url is http", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("API_BASE_URL", "http://api.example.com/api/v1");

    expect(() => serverEnv.apiBaseUrl).toThrow(
      "API_BASE_URL must use https in production"
    );
  });

  it("throws in production when it is missing", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("API_BASE_URL", "");

    expect(() => serverEnv.apiBaseUrl).toThrow("API_BASE_URL is not configured");
  });

  it("allows local http in development and falls back to localhost", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("API_BASE_URL", "http://10.0.2.2:8080/api/v1");

    expect(serverEnv.apiBaseUrl).toBe("http://10.0.2.2:8080/api/v1");

    vi.stubEnv("API_BASE_URL", "");

    expect(serverEnv.apiBaseUrl).toBe("http://localhost:8080/api/v1");
  });
});
