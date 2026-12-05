import { describe, expect, it } from "vitest";
import { isValidRut } from "./chilean-rut";

describe("isValidRut", () => {
  it("accepts valid RUTs with or without dots and dash", () => {
    expect(isValidRut("12.345.678-5")).toBe(true);
    expect(isValidRut("123456785")).toBe(true);
    expect(isValidRut("11.111.111-1")).toBe(true);
  });

  it("accepts the K check digit in either case", () => {
    expect(isValidRut("10.000.013-K")).toBe(true);
    expect(isValidRut("10000013-k")).toBe(true);
  });

  it("rejects a wrong check digit, short numbers and garbage", () => {
    expect(isValidRut("12.345.678-9")).toBe(false);
    expect(isValidRut("999-9")).toBe(false);
    expect(isValidRut("abc")).toBe(false);
    expect(isValidRut("")).toBe(false);
  });
});
