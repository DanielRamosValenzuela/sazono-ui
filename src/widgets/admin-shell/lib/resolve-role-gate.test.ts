import { describe, expect, it } from "vitest";
import { resolveRoleGate } from "./resolve-role-gate";

const platform = {
  isPlatformAdmin: true,
  isPlatformOwner: true,
  isRestaurantAdmin: false,
  canAccessReports: false,
};
const support = {
  isPlatformAdmin: true,
  isPlatformOwner: false,
  isRestaurantAdmin: false,
  canAccessReports: false,
};
const restaurantAdmin = {
  isPlatformAdmin: false,
  isPlatformOwner: false,
  isRestaurantAdmin: true,
  canAccessReports: true,
};
const waiter = {
  isPlatformAdmin: false,
  isPlatformOwner: false,
  isRestaurantAdmin: false,
  canAccessReports: false,
};

describe("resolveRoleGate", () => {
  it("lets platform admins into platform routes", () => {
    expect(resolveRoleGate("platform", platform)).toBe("allowed");
  });

  it("redirects platform admins away from restaurant-only routes", () => {
    expect(resolveRoleGate("restaurantAdmin", platform)).toBe("redirectPlatform");
    expect(resolveRoleGate("reports", platform)).toBe("redirectPlatform");
  });

  it("keeps the access-denied screen for every other role", () => {
    expect(resolveRoleGate("platform", restaurantAdmin)).toBe("denied");
    expect(resolveRoleGate("restaurantAdmin", waiter)).toBe("denied");
    expect(resolveRoleGate("reports", waiter)).toBe("denied");
  });

  it("allows restaurant admins and report viewers where expected", () => {
    expect(resolveRoleGate("restaurantAdmin", restaurantAdmin)).toBe("allowed");
    expect(resolveRoleGate("reports", restaurantAdmin)).toBe("allowed");
  });

  it("lets owners into owner-only platform routes", () => {
    expect(resolveRoleGate("platformOwner", platform)).toBe("allowed");
  });

  it("sends support back to /admin from owner-only platform routes", () => {
    expect(resolveRoleGate("platformOwner", support)).toBe("redirectPlatform");
  });

  it("keeps support inside the shared platform routes", () => {
    expect(resolveRoleGate("platform", support)).toBe("allowed");
  });

  it("denies restaurant staff on owner-only platform routes", () => {
    expect(resolveRoleGate("platformOwner", restaurantAdmin)).toBe("denied");
    expect(resolveRoleGate("platformOwner", waiter)).toBe("denied");
  });
});
