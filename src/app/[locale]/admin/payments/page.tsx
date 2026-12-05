import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { PaymentsPanel } from "@/widgets/restaurant-dashboard/ui/payments-panel";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navPayments", { namespace: "AdminShell" });

export default async function AdminPaymentsPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/payments">
      <RoleGate allow="restaurantAdmin">
        <PaymentsPanel />
      </RoleGate>
    </RouteMessages>
  );
}
