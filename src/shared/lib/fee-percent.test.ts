import { describe, expect, it } from "vitest";
import { parseFeePercent } from "./fee-percent";

describe("parseFeePercent", () => {
  it.each([
    ["1", 100],
    ["1,5", 150],
    ["0.25", 25],
    ["100", 10000],
    ["101", null],
    ["1.234", null],
    ["-1", null],
    ["", null],
    ["abc", null],
  ])("reads %s as %s", (value, expected) => {
    expect(parseFeePercent(value)).toBe(expected);
  });
});
