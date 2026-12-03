import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import { TermsPage } from "@/views/terms";
import { pageMetadata } from "@/shared/config/page-metadata";

type TerminosPageProps = {
  params: Promise<{ locale: string }>;
};

export const generateMetadata = pageMetadata("terms", { publicPath: "/terminos" });

export default async function TerminosPage({ params }: TerminosPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <AreaIntlProvider area="public">
      <TermsPage />
    </AreaIntlProvider>
  );
}
