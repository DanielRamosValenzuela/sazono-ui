"use client";

import { useEffect, type PropsWithChildren } from "react";
import { useRouter } from "@/i18n/navigation";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";

export function StaffHomeGate({ children }: PropsWithChildren) {
  const router = useRouter();
  const session = useAdminSession();
  const isStationOnly =
    session.user?.profileType === "staff" &&
    session.user.branchRoles.length > 0 &&
    !session.canAccessFloor;

  useEffect(() => {
    if (isStationOnly && session.canAccessKitchen) {
      router.replace("/staff/kitchen");
    }
  }, [isStationOnly, session.canAccessKitchen, router]);

  if (isStationOnly && session.canAccessKitchen) {
    return null;
  }

  return <>{children}</>;
}
