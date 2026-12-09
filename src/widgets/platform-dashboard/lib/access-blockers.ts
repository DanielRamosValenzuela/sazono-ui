import type {
  RestaurantBranchSummary,
  RestaurantStaffMember,
  RestaurantStatus,
} from "@/shared/types/analytics";

export type RestaurantAccessBlocker = "RESTAURANT_INACTIVE" | "NO_ACTIVE_BRANCHES";

export type MemberAccessBlocker =
  | "ACCOUNT_DISABLED"
  | "ACCOUNT_NOT_ACTIVATED"
  | "NO_ACTIVE_ROLES"
  | "ROLES_ONLY_IN_INACTIVE_BRANCHES";

export function restaurantAccessBlockers(
  status: RestaurantStatus,
  branches: RestaurantBranchSummary[],
): RestaurantAccessBlocker[] {
  const blockers: RestaurantAccessBlocker[] = [];

  if (status !== "ACTIVE") {
    blockers.push("RESTAURANT_INACTIVE");
  }

  if (!branches.some((branch) => branch.status === "ACTIVE")) {
    blockers.push("NO_ACTIVE_BRANCHES");
  }

  return blockers;
}

export function memberAccessBlockers(
  member: Pick<RestaurantStaffMember, "status" | "branchRoles">,
  branches: RestaurantBranchSummary[],
): MemberAccessBlocker[] {
  if (member.status === "DISABLED") {
    return ["ACCOUNT_DISABLED"];
  }

  if (member.status === "INVITED") {
    return ["ACCOUNT_NOT_ACTIVATED"];
  }

  if (member.branchRoles.length === 0) {
    return ["NO_ACTIVE_ROLES"];
  }

  const statusByBranch = new Map(
    branches.map((branch) => [branch.branchId, branch.status]),
  );

  return member.branchRoles.every(
    (role) => statusByBranch.get(role.branchId) === "INACTIVE",
  )
    ? ["ROLES_ONLY_IN_INACTIVE_BRANCHES"]
    : [];
}
