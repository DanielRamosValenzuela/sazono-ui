import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { InactiveBranchesGate } from "@/widgets/admin-shell/ui/inactive-branches-gate";
import KitchenBoardPage from "@/views/kitchen-board";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navKitchen", { namespace: "AdminShell" });

export default async function LocaleStaffKitchenPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/staff/kitchen">
      <InactiveBranchesGate>
        <KitchenBoardPage />
      </InactiveBranchesGate>
    </RouteMessages>
  );
}
