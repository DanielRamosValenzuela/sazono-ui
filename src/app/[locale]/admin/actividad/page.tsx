import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { ActivityLogPanel } from "@/widgets/admin-activity/ui/activity-log-panel";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navActivity", { namespace: "AdminShell" });

export default async function AdminActivityPage({
  params,
}: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/actividad">
      <RoleGate allow="restaurantAdmin">
        <ActivityLogPanel />
      </RoleGate>
    </RouteMessages>
  );
}
