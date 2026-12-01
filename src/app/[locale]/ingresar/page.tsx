import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import { FindRestaurant } from "@/widgets/find-restaurant";

type IngresarPageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export default async function IngresarPage({ params }: IngresarPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AreaIntlProvider area="public">
      <FindRestaurant />
    </AreaIntlProvider>
  );
}
