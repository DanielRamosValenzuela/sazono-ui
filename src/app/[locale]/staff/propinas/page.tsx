import { setRequestLocale } from "next-intl/server";
import { RouteMessages } from "@/i18n/route-messages";
import { MyTipsPage } from "@/widgets/tips/ui/my-tips-page";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("navMyTips", { namespace: "AdminShell" });

export default async function MyTipsRoutePage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <RouteMessages entry="page/staff/propinas">
      <MyTipsPage />
    </RouteMessages>
  );
}
