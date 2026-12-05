import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import StaffDashboardPage from "@/views/staff-dashboard";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navTables", { namespace: "AdminShell" });

export default async function LocaleStaffPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/staff">
      <StaffDashboardPage />
    </RouteMessages>
  );
}
