import type { AuthenticatedProfile } from "@/shared/types/auth";

const UNKNOWN = "—";

type SupportMessageInput = {
  user: AuthenticatedProfile | null;
  branchId: string;
  pathname: string;
  locale: string;
  appVersion: string;
};

export function supportMessageParams({
  user,
  branchId,
  pathname,
  locale,
  appVersion,
}: SupportMessageInput) {
  const branches = user?.branchRoles ?? [];
  const branch = branches.find((item) => item.branchId === branchId) ?? branches[0];

  return {
    restaurant: user?.restaurantSlug || UNKNOWN,
    branch: branch?.branchName || UNKNOWN,
    route: pathname,
    locale,
    version: appVersion,
  };
}
