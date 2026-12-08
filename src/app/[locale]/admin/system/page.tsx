import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { SystemStatus } from "@/widgets/platform-system/ui/system-status";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navSystem", { namespace: "AdminShell" });

export default async function AdminSystemPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/system">
      <RoleGate allow="platform">
        <SystemStatus />
      </RoleGate>
    </RouteMessages>
  );
}
