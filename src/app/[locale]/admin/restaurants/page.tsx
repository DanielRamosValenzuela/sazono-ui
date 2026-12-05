import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { RestaurantsDirectory } from "@/widgets/platform-dashboard/ui/restaurants-directory";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navRestaurants", { namespace: "AdminShell" });

export default async function AdminRestaurantsPage({
  params,
}: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/restaurants">
      <RoleGate allow="platform">
        <RestaurantsDirectory />
      </RoleGate>
    </RouteMessages>
  );
}
