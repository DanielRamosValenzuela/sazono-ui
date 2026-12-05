import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { RestaurantDetail } from "@/widgets/platform-dashboard/ui/restaurant-detail";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
    restaurantId: string;
  }>;
};

export const generateMetadata = pageMetadata("navRestaurants", { namespace: "AdminShell" });

export default async function AdminRestaurantDetailPage({
  params,
}: LocalePageProps) {
  const { locale, restaurantId } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/restaurants/[restaurantId]">
      <RoleGate allow="platform">
        <RestaurantDetail restaurantId={restaurantId} />
      </RoleGate>
    </RouteMessages>
  );
}
