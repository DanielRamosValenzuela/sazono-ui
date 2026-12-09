import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { MonthlyStatements } from "@/widgets/platform-dashboard/ui/monthly-statements";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navBilling", { namespace: "AdminShell" });

export default async function AdminBillingPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/billing">
      <RoleGate allow="platformOwner">
        <MonthlyStatements />
      </RoleGate>
    </RouteMessages>
  );
}
