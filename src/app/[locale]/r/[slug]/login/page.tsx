import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import { RestaurantLogin } from "@/widgets/restaurant-login";

type RestaurantLoginPageProps = {
  params: Promise<{
    locale: string;
    slug: string;
  }>;
};

export default async function RestaurantLoginPage({
  params,
}: RestaurantLoginPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  return (
    <AreaIntlProvider area="login">
      <RestaurantLogin slug={slug} />
    </AreaIntlProvider>
  );
}
