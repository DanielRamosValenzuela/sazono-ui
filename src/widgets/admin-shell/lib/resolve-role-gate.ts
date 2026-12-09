export type RoleGateAllow =
  | "platform"
  | "platformOwner"
  | "restaurantAdmin"
  | "reports";

export type RoleGateOutcome = "allowed" | "redirectPlatform" | "denied";

type RoleGateSession = {
  isPlatformAdmin: boolean;
  isPlatformOwner: boolean;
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
      : allow === "platformOwner"
        ? session.isPlatformOwner
        : allow === "reports"
          ? session.canAccessReports
          : session.isRestaurantAdmin;

  if (isAllowed) {
    return "allowed";
  }

  return session.isPlatformAdmin ? "redirectPlatform" : "denied";
}
