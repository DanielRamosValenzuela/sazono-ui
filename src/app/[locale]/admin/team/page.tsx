import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { TeamPanel } from "@/widgets/restaurant-dashboard/ui/team-panel";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navTeam", { namespace: "AdminShell" });

export default async function AdminTeamPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/team">
      <RoleGate allow="restaurantAdmin">
        <TeamPanel />
      </RoleGate>
    </RouteMessages>
  );
}
