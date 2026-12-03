import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import { PrivacyPage } from "@/views/privacy";
import { pageMetadata } from "@/shared/config/page-metadata";

type PrivacidadPageProps = {
  params: Promise<{ locale: string }>;
};

export const generateMetadata = pageMetadata("privacy", { publicPath: "/privacidad" });

export default async function PrivacidadPage({
  params,
}: PrivacidadPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <AreaIntlProvider area="public">
      <PrivacyPage />
    </AreaIntlProvider>
  );
}
