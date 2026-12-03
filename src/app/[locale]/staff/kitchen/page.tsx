import { setRequestLocale } from "next-intl/server";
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

  return <KitchenBoardPage />;
}
