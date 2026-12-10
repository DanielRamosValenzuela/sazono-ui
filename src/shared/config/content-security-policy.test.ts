import { afterEach, describe, expect, it, vi } from "vitest";
import { isCspEnabled, resolveCspMode } from "./content-security-policy";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("resolveCspMode", () => {
  it("defaults to enforce in production and report-only elsewhere", () => {
    expect(resolveCspMode(undefined, "production")).toBe("enforce");
    expect(resolveCspMode("", "production")).toBe("enforce");
    expect(resolveCspMode(undefined, "development")).toBe("report-only");
    expect(resolveCspMode(undefined, undefined)).toBe("report-only");
  });

  it("does not honour off in production and falls back to enforce", () => {
    expect(resolveCspMode("off", "production")).toBe("enforce");
    expect(resolveCspMode("OFF", "production")).toBe("enforce");
    expect(resolveCspMode(" off ", "production")).toBe("enforce");
  });

  it("honours off outside production", () => {
    expect(resolveCspMode("off", "development")).toBe("off");
    expect(resolveCspMode("off", "test")).toBe("off");
    expect(resolveCspMode("off", undefined)).toBe("off");
  });

  it("keeps report-only and enforce as configured in every environment", () => {
    expect(resolveCspMode("report-only", "production")).toBe("report-only");
    expect(resolveCspMode("enforce", "production")).toBe("enforce");
    expect(resolveCspMode("report-only", "development")).toBe("report-only");
    expect(resolveCspMode("enforce", "development")).toBe("enforce");
  });

  it("ignores unknown values", () => {
    expect(resolveCspMode("nonsense", "production")).toBe("enforce");
    expect(resolveCspMode("nonsense", "development")).toBe("report-only");
  });
});

describe("isCspEnabled", () => {
  it("stays enabled in production even with CSP_MODE=off", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CSP_MODE", "off");

    expect(isCspEnabled()).toBe(true);
  });

  it("can be disabled outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("CSP_MODE", "off");

    expect(isCspEnabled()).toBe(false);
  });
});
