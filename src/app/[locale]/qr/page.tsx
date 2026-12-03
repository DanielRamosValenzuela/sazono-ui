import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import QrEntryPage from "@/views/qr-entry";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("qr");

export default async function LocaleQrPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AreaIntlProvider area="diner">
      <QrEntryPage />
    </AreaIntlProvider>
  );
}
