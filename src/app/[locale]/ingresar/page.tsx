import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import { FindRestaurant } from "@/widgets/find-restaurant";
import { pageMetadata } from "@/shared/config/page-metadata";

type IngresarPageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("login");

export default async function IngresarPage({ params }: IngresarPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AreaIntlProvider area="public">
      <FindRestaurant />
    </AreaIntlProvider>
  );
}
