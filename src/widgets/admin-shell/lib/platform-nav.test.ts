import { describe, expect, it } from "vitest";
import { platformNavFor } from "./platform-nav";

describe("platformNavFor", () => {
  it("gives owners every entry, with the team page last", () => {
    expect(platformNavFor(true).map((entry) => entry.href)).toEqual([
      "/admin",
      "/admin/restaurants",
      "/admin/leads",
      "/admin/billing",
      "/admin/settings",
      "/admin/system",
      "/admin/platform-team",
    ]);
  });

  it("gives support overview, restaurants, leads, read-only settings and system status", () => {
    expect(platformNavFor(false).map((entry) => entry.labelKey)).toEqual([
      "navOverview",
      "navRestaurants",
      "navLeads",
      "navSettings",
      "navSystem",
    ]);
  });

  it("marks only the overview as exact", () => {
    const exact = platformNavFor(true).filter((entry) => entry.exact);

    expect(exact.map((entry) => entry.href)).toEqual(["/admin"]);
  });
});
