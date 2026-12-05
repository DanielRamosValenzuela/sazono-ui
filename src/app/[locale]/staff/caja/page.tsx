import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { InactiveBranchesGate } from "@/widgets/admin-shell/ui/inactive-branches-gate";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { CashRegisterPanel } from "@/widgets/cash-register";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navCash", { namespace: "AdminShell" });

export default async function LocaleStaffCashPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/staff/caja">
      <RoleGate allow="reports">
        <InactiveBranchesGate>
          <CashRegisterPanel />
        </InactiveBranchesGate>
      </RoleGate>
    </RouteMessages>
  );
}
