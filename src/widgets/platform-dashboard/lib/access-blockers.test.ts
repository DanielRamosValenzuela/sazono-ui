import { describe, expect, it } from "vitest";
import type {
  RestaurantBranchSummary,
  RestaurantStaffMember,
} from "@/shared/types/analytics";
import { memberAccessBlockers, restaurantAccessBlockers } from "./access-blockers";

const centro: RestaurantBranchSummary = {
  branchId: "b-centro",
  name: "Centro",
  address: null,
  status: "ACTIVE",
};
const costanera: RestaurantBranchSummary = {
  branchId: "b-costanera",
  name: "Costanera",
  address: null,
  status: "INACTIVE",
};

function member(patch: Partial<RestaurantStaffMember> = {}): RestaurantStaffMember {
  return {
    staffUserId: "s1",
    email: "ana@casasur.cl",
    firstName: "Ana",
    lastName: "Diaz",
    status: "ACTIVE",
    branchRoles: [{ branchId: "b-centro", branchName: "Centro", role: "WAITER" }],
    ...patch,
  };
}

describe("restaurantAccessBlockers", () => {
  it("has nothing to report for an active restaurant with an active branch", () => {
    expect(restaurantAccessBlockers("ACTIVE", [centro, costanera])).toEqual([]);
  });

  it("reports an inactive restaurant", () => {
    expect(restaurantAccessBlockers("INACTIVE", [centro])).toEqual(["RESTAURANT_INACTIVE"]);
  });

  it("reports a restaurant whose branches are all inactive or that has none", () => {
    expect(restaurantAccessBlockers("ACTIVE", [costanera])).toEqual(["NO_ACTIVE_BRANCHES"]);
    expect(restaurantAccessBlockers("ACTIVE", [])).toEqual(["NO_ACTIVE_BRANCHES"]);
  });

  it("reports both reasons together", () => {
    expect(restaurantAccessBlockers("INACTIVE", [costanera])).toEqual([
      "RESTAURANT_INACTIVE",
      "NO_ACTIVE_BRANCHES",
    ]);
  });
});

describe("memberAccessBlockers", () => {
  it("has nothing to report for an active person with a role in an active branch", () => {
    expect(memberAccessBlockers(member(), [centro, costanera])).toEqual([]);
  });

  it("reports a disabled account and ignores the other reasons", () => {
    expect(
      memberAccessBlockers(member({ status: "DISABLED", branchRoles: [] }), [centro]),
    ).toEqual(["ACCOUNT_DISABLED"]);
  });

  it("reports an invitation that was never accepted", () => {
    expect(memberAccessBlockers(member({ status: "INVITED" }), [centro])).toEqual([
      "ACCOUNT_NOT_ACTIVATED",
    ]);
  });

  it("reports an active person without any active role", () => {
    expect(memberAccessBlockers(member({ branchRoles: [] }), [centro])).toEqual([
      "NO_ACTIVE_ROLES",
    ]);
  });

  it("reports a person whose roles are all in inactive branches", () => {
    expect(
      memberAccessBlockers(
        member({
          branchRoles: [{ branchId: "b-costanera", branchName: "Costanera", role: "ADMIN" }],
        }),
        [centro, costanera],
      ),
    ).toEqual(["ROLES_ONLY_IN_INACTIVE_BRANCHES"]);
  });

  it("does not report anything when at least one role is in an active branch", () => {
    expect(
      memberAccessBlockers(
        member({
          branchRoles: [
            { branchId: "b-costanera", branchName: "Costanera", role: "ADMIN" },
            { branchId: "b-centro", branchName: "Centro", role: "WAITER" },
          ],
        }),
        [centro, costanera],
      ),
    ).toEqual([]);
  });
});
