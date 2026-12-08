export type RoleGateAllow = "platform" | "restaurantAdmin" | "reports";

export type RoleGateOutcome = "allowed" | "redirectPlatform" | "denied";

type RoleGateSession = {
  isPlatformAdmin: boolean;
  isRestaurantAdmin: boolean;
  canAccessReports: boolean;
};

export function resolveRoleGate(
  allow: RoleGateAllow,
  session: RoleGateSession
): RoleGateOutcome {
  const isAllowed =
    allow === "platform"
      ? session.isPlatformAdmin
      : allow === "reports"
        ? session.canAccessReports
        : session.isRestaurantAdmin;

  if (isAllowed) {
    return "allowed";
  }

  return session.isPlatformAdmin ? "redirectPlatform" : "denied";
}
