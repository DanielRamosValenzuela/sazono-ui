import { describe, expect, it } from "vitest";
import type { AuthenticatedProfile, BranchRole } from "@/shared/types/auth";
import {
  defaultAudience,
  deriveAudiences,
  isHelpAudience,
  visibleAudienceTabs,
} from "./audience";

function staff(roles: BranchRole[], extra: Partial<AuthenticatedProfile> = {}): AuthenticatedProfile {
  return {
    authIdentityId: "auth-1",
    profileType: "staff",
    profileId: "profile-1",
    email: "a@b.cl",
    firstName: "Ana",
    lastName: "Pérez",
    restaurantId: "rest-1",
    branchRoles: roles.map((role, position) => ({
      branchId: `branch-${position}`,
      branchName: `Sucursal ${position}`,
      role,
    })),
    ...extra,
  };
}

function platform(platformRole?: "OWNER" | "SUPPORT"): AuthenticatedProfile {
  return {
    ...staff([]),
    profileType: "platform_admin",
    restaurantId: null,
    platformRole,
  };
}

describe("deriveAudiences", () => {
  it("gives the diner audience when nobody is signed in", () => {
    expect(deriveAudiences(null)).toEqual(["diner"]);
    expect(deriveAudiences(undefined)).toEqual(["diner"]);
  });

  it.each([
    ["ADMIN", "admin"],
    ["SUPERVISOR", "supervisor"],
    ["WAITER", "waiter"],
    ["KITCHEN", "kitchen"],
    ["BAR", "kitchen"],
    ["CASHIER", "cashier"],
  ] as const)("maps the %s branch role to %s", (role, audience) => {
    expect(deriveAudiences(staff([role]))).toEqual([audience]);
  });

  it("merges kitchen and bar into one audience", () => {
    expect(deriveAudiences(staff(["KITCHEN", "BAR"]))).toEqual(["kitchen"]);
  });

  it("returns the union of roles held in different branches", () => {
    expect(deriveAudiences(staff(["CASHIER", "WAITER", "WAITER"]))).toEqual([
      "waiter",
      "cashier",
    ]);
  });

  it("falls back to admin for an owner without branches and to diner otherwise", () => {
    expect(deriveAudiences(staff([], { isRestaurantOwner: true }))).toEqual(["admin"]);
    expect(deriveAudiences(staff([]))).toEqual(["diner"]);
  });

  it("derives platform and support from the platform role", () => {
    expect(deriveAudiences(platform("OWNER"))).toEqual(["platform", "support"]);
    expect(deriveAudiences(platform(undefined))).toEqual(["platform", "support"]);
    expect(deriveAudiences(platform("SUPPORT"))).toEqual(["support"]);
  });
});

describe("defaultAudience", () => {
  it("picks the most privileged audience", () => {
    expect(defaultAudience(["waiter", "cashier"])).toBe("cashier");
    expect(defaultAudience(["waiter", "admin"])).toBe("admin");
    expect(defaultAudience(["platform", "support"])).toBe("platform");
    expect(defaultAudience(["support"])).toBe("support");
    expect(defaultAudience(["diner"])).toBe("diner");
    expect(defaultAudience([])).toBe("diner");
  });
});

describe("visibleAudienceTabs", () => {
  it("hides platform and support from non-platform sessions", () => {
    expect(visibleAudienceTabs(["diner"])).toEqual([
      "diner",
      "waiter",
      "kitchen",
      "cashier",
      "supervisor",
      "admin",
    ]);
    expect(visibleAudienceTabs(["admin"])).not.toContain("platform");
    expect(visibleAudienceTabs(["admin"])).not.toContain("support");
  });

  it("shows only the platform tabs the session holds", () => {
    expect(visibleAudienceTabs(["support"])).toContain("support");
    expect(visibleAudienceTabs(["support"])).not.toContain("platform");
    expect(visibleAudienceTabs(["platform", "support"]).slice(-2)).toEqual([
      "platform",
      "support",
    ]);
  });
});

describe("isHelpAudience", () => {
  it("accepts only known audiences", () => {
    expect(isHelpAudience("waiter")).toBe(true);
    expect(isHelpAudience("owner")).toBe(false);
    expect(isHelpAudience(null)).toBe(false);
  });
});
