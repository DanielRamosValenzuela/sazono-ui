import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { ConsolidatedPanel } from "@/widgets/consolidated";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navConsolidated", { namespace: "AdminShell" });

export default async function AdminConsolidatedPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/consolidated">
      <RoleGate allow="restaurantAdmin">
        <ConsolidatedPanel />
      </RoleGate>
    </RouteMessages>
  );
}
