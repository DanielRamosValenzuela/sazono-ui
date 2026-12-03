import { setRequestLocale } from "next-intl/server";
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
    <RoleGate allow="platform">
      <MonthlyStatements />
    </RoleGate>
  );
}
