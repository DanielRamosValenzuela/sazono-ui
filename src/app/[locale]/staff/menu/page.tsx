import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import MenuStudioPage from "@/views/menu-studio";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navMenu", { namespace: "AdminShell" });

export default async function LocaleStaffMenuPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/staff/menu">
      <RoleGate allow="restaurantAdmin">
        <MenuStudioPage />
      </RoleGate>
    </RouteMessages>
  );
}
