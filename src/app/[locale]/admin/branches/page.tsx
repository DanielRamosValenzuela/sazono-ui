import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { BranchesPanel } from "@/widgets/restaurant-dashboard/ui/branches-panel";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navBranches", { namespace: "AdminShell" });

export default async function AdminBranchesPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/branches">
      <RoleGate allow="restaurantAdmin">
        <BranchesPanel />
      </RoleGate>
    </RouteMessages>
  );
}
