import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { ReportsPanel } from "@/widgets/reports";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navReports", { namespace: "AdminShell" });

export default async function AdminReportsPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/reports">
      <RoleGate allow="reports">
        <ReportsPanel />
      </RoleGate>
    </RouteMessages>
  );
}
