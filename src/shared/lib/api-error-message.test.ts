import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/http-client";
import {
  apiErrorMessage,
  registerApiErrorTranslator,
  resolveApiErrorMessage,
  type ApiErrorTranslator,
} from "./api-error-message";

const dictionary: Record<string, string> = {
  generic: "generic",
  network: "network",
  sessionExpired: "sessionExpired",
  rateLimited: "rateLimited:{seconds}",
  server: "server",
  validation: "validation",
  forbidden: "forbidden",
  "codes.TABLE_BUSY": "busy:{table}",
  "codes.PIN_LOCKED": "locked:{minutes}/{seconds}",
};

const t: ApiErrorTranslator = Object.assign(
  (key: string, values: Record<string, string | number> = {}) =>
    (dictionary[key] ?? key).replace(/\{(\w+)\}/g, (_m, name) => String(values[name])),
  { has: (key: string) => key in dictionary }
);

describe("resolveApiErrorMessage", () => {
  it("falls back for values that are not ApiError", () => {
    expect(resolveApiErrorMessage(new Error("x"), t, "es")).toBe("generic");
    expect(resolveApiErrorMessage("x", t, "es", "mine")).toBe("mine");
  });

  it("prefers a translated backend code and interpolates details", () => {
    const error = new ApiError("m", 409, { code: "TABLE_BUSY", table: "M3" });
    expect(resolveApiErrorMessage(error, t, "es")).toBe("busy:M3");
  });

  it("derives seconds and minutes from the body, the header or the default", () => {
    const fromBody = new ApiError("m", 429, { code: "PIN_LOCKED", retryAfterSeconds: 125.2 });
    expect(resolveApiErrorMessage(fromBody, t, "es")).toBe("locked:3/126");

    const fromHeader = new ApiError("m", 429, { code: "PIN_LOCKED" }, 30);
    expect(resolveApiErrorMessage(fromHeader, t, "es")).toBe("locked:0/30");

    const fallback = new ApiError("m", 429, { code: "PIN_LOCKED" });
    expect(resolveApiErrorMessage(fallback, t, "es")).toBe("locked:0/30");
  });

  it("maps status classes when there is no known code", () => {
    expect(resolveApiErrorMessage(new ApiError("m", 0), t, "es")).toBe("network");
    expect(resolveApiErrorMessage(new ApiError("m", 429, null, 12), t, "es")).toBe(
      "rateLimited:12"
    );
    expect(resolveApiErrorMessage(new ApiError("m", 503), t, "es")).toBe("server");
    expect(resolveApiErrorMessage(new ApiError("m", 403), t, "es")).toBe("forbidden");
    expect(resolveApiErrorMessage(new ApiError("m", 400, { message: ["a"] }), t, "es")).toBe(
      "validation"
    );
  });

  it("distinguishes an expired session from wrong credentials on 401", () => {
    const error = new ApiError("m", 401);
    expect(resolveApiErrorMessage(error, t, "es")).toBe("sessionExpired");
    expect(resolveApiErrorMessage(error, t, "es", "bad credentials", { credentials: true })).toBe(
      "bad credentials"
    );
  });

  it("shows the Spanish backend message only in Spanish", () => {
    const error = new ApiError("m", 409, { message: "Monto inválido" });
    expect(resolveApiErrorMessage(error, t, "es")).toBe("Monto inválido");
    expect(resolveApiErrorMessage(error, t, "en", "fb")).toBe("fb");
  });

  it("maps an unprocessable request to the validation sentence in every locale", () => {
    const error = new ApiError("m", 422, { message: "Monto inválido" });
    expect(resolveApiErrorMessage(error, t, "en", "fb")).toBe("validation");
  });

  it("does not let a throwing translator break the caller", () => {
    const broken = Object.assign(
      () => {
        throw new Error("icu");
      },
      { has: () => true }
    ) as ApiErrorTranslator;
    const error = new ApiError("m", 409, { code: "TABLE_BUSY" });
    expect(resolveApiErrorMessage(error, broken, "es", "fb")).toBe("fb");
  });
});

describe("apiErrorMessage", () => {
  it("uses the registered translator", () => {
    registerApiErrorTranslator(t, "es");
    expect(apiErrorMessage(new ApiError("m", 0))).toBe("network");
    expect(apiErrorMessage(new Error("x"), "fb")).toBe("fb");
  });
});
