import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { PlatformSettings } from "@/widgets/platform-settings/ui/platform-settings";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navSettings", { namespace: "AdminShell" });

export default async function AdminSettingsPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/settings">
      <RoleGate allow="platformOwner">
        <PlatformSettings />
      </RoleGate>
    </RouteMessages>
  );
}
