import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { RoleGate } from "@/widgets/admin-shell/ui/role-gate";
import { PrintingPanel } from "@/widgets/admin-printing/ui/printing-panel";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navPrinting", { namespace: "AdminShell" });

export default async function AdminPrintingPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/admin/impresion">
      <RoleGate allow="restaurantAdmin">
        <PrintingPanel />
      </RoleGate>
    </RouteMessages>
  );
}
