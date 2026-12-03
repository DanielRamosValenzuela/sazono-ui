import { setRequestLocale } from "next-intl/server";
import MenuStudioPage from "@/views/menu-studio";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navMenu", { namespace: "AdminShell" });

export default async function LocaleStaffMenuPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <MenuStudioPage />;
}
