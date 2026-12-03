import { setRequestLocale } from "next-intl/server";
import { RestaurantLogin } from "@/widgets/restaurant-login";
import { pageMetadata } from "@/shared/config/page-metadata";

type RestaurantLoginPageProps = {
  params: Promise<{
    locale: string;
    slug: string;
  }>;
};

export const generateMetadata = pageMetadata("restaurantLogin");

export default async function RestaurantLoginPage({
  params,
}: RestaurantLoginPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  return <RestaurantLogin slug={slug} />;
}
