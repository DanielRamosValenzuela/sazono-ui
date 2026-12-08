import { describe, expect, it } from "vitest";
import { resolveRoleGate } from "./resolve-role-gate";

const platform = {
  isPlatformAdmin: true,
  isRestaurantAdmin: false,
  canAccessReports: false,
};
const restaurantAdmin = {
  isPlatformAdmin: false,
  isRestaurantAdmin: true,
  canAccessReports: true,
};
const waiter = {
  isPlatformAdmin: false,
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
});
