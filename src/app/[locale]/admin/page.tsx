import { setRequestLocale } from "next-intl/server";
import { OverviewSwitch } from "@/widgets/admin-shell/ui/overview-switch";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navOverview", { namespace: "AdminShell" });

export default async function LocaleAdminPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <OverviewSwitch />;
}
