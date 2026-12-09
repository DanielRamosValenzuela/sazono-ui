import type { AuthenticatedProfile, BranchRole } from "@/shared/types/auth";
import { HELP_AUDIENCES, type HelpAudience } from "./types";

const BRANCH_ROLE_AUDIENCE: Record<BranchRole, HelpAudience> = {
  ADMIN: "admin",
  SUPERVISOR: "supervisor",
  WAITER: "waiter",
  KITCHEN: "kitchen",
  BAR: "kitchen",
  CASHIER: "cashier",
};

const DEFAULT_PRIORITY: readonly HelpAudience[] = [
  "platform",
  "support",
  "admin",
  "supervisor",
  "cashier",
  "waiter",
  "kitchen",
  "diner",
];

const PLATFORM_ONLY_TABS: readonly HelpAudience[] = ["platform", "support"];

export function deriveAudiences(
  user: AuthenticatedProfile | null | undefined,
): HelpAudience[] {
  if (!user) {
    return ["diner"];
  }

  if (user.profileType === "platform_admin") {
    return user.platformRole === "SUPPORT" ? ["support"] : ["platform", "support"];
  }

  const found = new Set<HelpAudience>();

  for (const { role } of user.branchRoles) {
    const audience = BRANCH_ROLE_AUDIENCE[role];

    if (audience) {
      found.add(audience);
    }
  }

  if (found.size === 0 && user.isRestaurantOwner === true) {
    found.add("admin");
  }

  if (found.size === 0) {
    return ["diner"];
  }

  return HELP_AUDIENCES.filter((audience) => found.has(audience));
}

export function defaultAudience(audiences: readonly HelpAudience[]): HelpAudience {
  return (
    DEFAULT_PRIORITY.find((audience) => audiences.includes(audience)) ?? "diner"
  );
}

export function visibleAudienceTabs(
  audiences: readonly HelpAudience[],
): HelpAudience[] {
  return HELP_AUDIENCES.filter(
    (audience) =>
      !PLATFORM_ONLY_TABS.includes(audience) || audiences.includes(audience),
  );
}

export function isHelpAudience(value: string | null | undefined): value is HelpAudience {
  return HELP_AUDIENCES.some((audience) => audience === value);
}
