import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { InactiveBranchesGate } from "@/widgets/admin-shell/ui/inactive-branches-gate";
import PrintDevicePage from "@/views/print-device";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navPrinting", { namespace: "AdminShell" });

export default async function LocaleStaffPrintingPage({
  params,
}: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/staff/printing">
      <InactiveBranchesGate>
        <PrintDevicePage />
      </InactiveBranchesGate>
    </RouteMessages>
  );
}
