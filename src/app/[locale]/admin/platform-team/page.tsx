import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { PlatformTeam } from "@/widgets/platform-team/ui/platform-team";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navPlatformTeam", { namespace: "AdminShell" });

export default async function AdminPlatformTeamPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/platform-team">
      <RoleGate allow="platformOwner">
        <PlatformTeam />
      </RoleGate>
    </RouteMessages>
  );
}
