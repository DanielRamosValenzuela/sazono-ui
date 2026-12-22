import { describe, expect, it } from "vitest";
import { previewSplit, proposalIssue } from "./tip-math";

const equal = (...ids: string[]) =>
  ids.map((staffUserId) => ({ staffUserId, weight: 1 }));

describe("previewSplit", () => {
  it("hands the remainder one unit at a time in staff id order", () => {
    expect([...previewSplit("1000", equal("c", "a", "b"))]).toEqual([
      ["c", 333],
      ["a", 334],
      ["b", 333],
    ]);
  });

  it("uses cents when the total is not whole", () => {
    expect([...previewSplit("10.5", equal("a", "b", "c", "d"))]).toEqual([
      ["a", 2.63],
      ["b", 2.63],
      ["c", 2.62],
      ["d", 2.62],
    ]);
  });

  it("splits in proportion to the percents of the selected members", () => {
    const shares = previewSplit("9000", [
      { staffUserId: "a", weight: 50 },
      { staffUserId: "b", weight: 25 },
    ]);

    expect([...shares.values()]).toEqual([6000, 3000]);
  });

  it("returns nothing without participants", () => {
    expect(previewSplit("1000", []).size).toBe(0);
  });
});

describe("proposalIssue", () => {
  const waiter = (percent = "") => ({ roles: ["WAITER"], percent });
  const cook = (percent = "") => ({ roles: ["KITCHEN"], percent });

  it("needs members and at least one waiter", () => {
    expect(proposalIssue("EQUAL", [])).toBe("noMembers");
    expect(proposalIssue("EQUAL", [cook()])).toBe("noWaiter");
    expect(proposalIssue("EQUAL", [waiter(), cook()])).toBeNull();
  });

  it("needs positive percents adding up to exactly 100", () => {
    const split = (a: string, b: string) =>
      proposalIssue("PERCENT", [waiter(a), cook(b)]);

    expect(split("66,67", "33.33")).toBeNull();
    expect(split("66", "33")).toBe("percent");
    expect(split("100", "0")).toBe("percent");
    expect(split("", "100")).toBe("percent");
  });
});
