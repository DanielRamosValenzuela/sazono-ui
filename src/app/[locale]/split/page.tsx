import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import SplitPaymentPage from "@/views/split-payment";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
  searchParams: Promise<{
    token?: string;
  }>;
};

export const generateMetadata = pageMetadata("split");

export default async function LocaleSplitPage({
  params,
  searchParams,
}: LocalePageProps) {
  const { locale } = await params;
  const { token } = await searchParams;
  setRequestLocale(locale);

  return (
    <AreaIntlProvider area="diner">
      <SplitPaymentPage participantToken={token} />
    </AreaIntlProvider>
  );
}
