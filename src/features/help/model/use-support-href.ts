"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatAppVersion, readNativeAppVersion } from "@/features/app-update/model/native-app-version";
import { usePathname } from "@/i18n/navigation";
import { getSupportHref } from "@/shared/lib/support-contact";
import { useClientReady } from "@/shared/lib/use-client-ready";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import type { AuthenticatedProfile } from "@/shared/types/auth";
import { supportMessageParams } from "./support-context";

export function useSupportHref(user: AuthenticatedProfile | null) {
  const t = useTranslations("AdminShell");
  const locale = useLocale();
  const pathname = usePathname();
  const clientReady = useClientReady();
  const [branchId] = useRememberedBranch(
    (user?.branchRoles ?? []).map((item) => item.branchId),
  );
  const nativeVersion = clientReady ? readNativeAppVersion() : null;

  return getSupportHref(
    t(
      "supportMessage",
      supportMessageParams({
        user,
        branchId,
        pathname,
        locale,
        appVersion: nativeVersion ? formatAppVersion(nativeVersion) : "web",
      }),
    ),
  );
}
