import { setRequestLocale } from "next-intl/server";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { TaxInvoicingPanel } from "@/widgets/tax-invoicing/ui/tax-invoicing-panel";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navInvoicing", { namespace: "AdminShell" });

export default async function AdminInvoicingPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RoleGate allow="restaurantAdmin">
      <TaxInvoicingPanel />
    </RoleGate>
  );
}
