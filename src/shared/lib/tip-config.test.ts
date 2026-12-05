import { describe, expect, it } from "vitest";
import { isValidTipPercent, parseTipPresets, resolveTipConfig } from "./tip-config";

describe("tip config", () => {
  it("accepts whole percentages from 0 to 30", () => {
    expect(isValidTipPercent(0)).toBe(true);
    expect(isValidTipPercent(30)).toBe(true);
    expect(isValidTipPercent(31)).toBe(false);
    expect(isValidTipPercent(-1)).toBe(false);
    expect(isValidTipPercent(7.5)).toBe(false);
    expect(isValidTipPercent("10")).toBe(false);
  });

  it("parses, sorts and de-duplicates preset text", () => {
    expect(parseTipPresets("10, 5; 0 10")).toEqual([0, 5, 10]);
  });

  it("rejects empty, invalid or oversized preset lists", () => {
    expect(parseTipPresets("")).toBeNull();
    expect(parseTipPresets("5, abc")).toBeNull();
    expect(parseTipPresets("5, 40")).toBeNull();
    expect(parseTipPresets("0 5 10 15 20 25 30")).toBeNull();
  });

  it("falls back to the defaults and always includes the default percent", () => {
    expect(resolveTipConfig(null)).toEqual({ presets: [0, 5, 10], defaultPercent: 0 });
    expect(resolveTipConfig({ tipDefaultPercent: 15, tipPresets: [5, 10] })).toEqual({
      presets: [5, 10, 15],
      defaultPercent: 15,
    });
    expect(resolveTipConfig({ tipDefaultPercent: 99, tipPresets: [50] })).toEqual({
      presets: [0, 5, 10],
      defaultPercent: 0,
    });
  });
});
