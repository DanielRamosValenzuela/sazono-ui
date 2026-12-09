import type { AuthenticatedProfile } from "@/shared/types/auth";

export type PlatformRole = "OWNER" | "SUPPORT";

type PlatformRoleSource = Pick<AuthenticatedProfile, "profileType" | "platformRole">;

export function resolvePlatformRole(
  user: PlatformRoleSource | null | undefined
): PlatformRole | null {
  if (user?.profileType !== "platform_admin") {
    return null;
  }

  return user.platformRole === "SUPPORT" ? "SUPPORT" : "OWNER";
}
