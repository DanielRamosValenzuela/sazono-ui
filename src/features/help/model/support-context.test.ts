import { describe, expect, it } from "vitest";
import { supportMessageParams } from "./support-context";
import type { AuthenticatedProfile } from "@/shared/types/auth";

const staff = {
  profileType: "staff",
  restaurantSlug: "cafe-central",
  branchRoles: [
    { branchId: "b1", branchName: "Centro", role: "ADMIN" },
    { branchId: "b2", branchName: "Costanera", role: "WAITER" },
  ],
} as unknown as AuthenticatedProfile;

describe("supportMessageParams", () => {
  it("names the restaurant slug, the active branch, the route, the locale and the app version", () => {
    expect(
      supportMessageParams({
        user: staff,
        branchId: "b2",
        pathname: "/staff/caja",
        locale: "es",
        appVersion: "1.4+12",
      }),
    ).toEqual({
      restaurant: "cafe-central",
      branch: "Costanera",
      route: "/staff/caja",
      locale: "es",
      version: "1.4+12",
    });
  });

  it("falls back to the first branch when the remembered one is not in the profile", () => {
    expect(
      supportMessageParams({
        user: staff,
        branchId: "other",
        pathname: "/staff",
        locale: "en",
        appVersion: "web",
      }).branch,
    ).toBe("Centro");
  });

  it("uses a dash for what the session does not know, and never reads email or ids", () => {
    const platform = {
      profileType: "platform_admin",
      email: "admin@sazono.cl",
      profileId: "p-1",
      restaurantId: null,
      branchRoles: [],
    } as unknown as AuthenticatedProfile;
    const params = supportMessageParams({
      user: platform,
      branchId: "",
      pathname: "/admin",
      locale: "es",
      appVersion: "web",
    });

    expect(params.restaurant).toBe("—");
    expect(params.branch).toBe("—");
    expect(JSON.stringify(params)).not.toContain("admin@sazono.cl");
    expect(JSON.stringify(params)).not.toContain("p-1");
  });

  it("works without a session", () => {
    expect(
      supportMessageParams({
        user: null,
        branchId: "",
        pathname: "/help",
        locale: "es",
        appVersion: "web",
      }).restaurant,
    ).toBe("—");
  });
});
