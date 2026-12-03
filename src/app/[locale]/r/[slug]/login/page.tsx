import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import { serverEnv } from "@/shared/config/server-env";
import type { RestaurantBySlug } from "@/shared/types/auth";
import { RestaurantLogin } from "@/widgets/restaurant-login";
import { pageMetadata } from "@/shared/config/page-metadata";

type RestaurantLoginPageProps = {
  params: Promise<{
    locale: string;
    slug: string;
  }>;
};

export const generateMetadata = pageMetadata("restaurantLogin");

async function fetchRestaurant(slug: string): Promise<RestaurantBySlug | null> {
  try {
    const response = await fetch(
      `${serverEnv.apiBaseUrl}/restaurants/by-slug/${encodeURIComponent(slug)}`,
      { next: { revalidate: 300 }, signal: AbortSignal.timeout(3000) }
    );

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as Partial<RestaurantBySlug>;

    return typeof data.name === "string" && typeof data.isActive === "boolean"
      ? { name: data.name, isActive: data.isActive }
      : null;
  } catch {
    return null;
  }
}

export default async function RestaurantLoginPage({
  params,
}: RestaurantLoginPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const restaurant = await fetchRestaurant(slug);

  return (
    <AreaIntlProvider area="login">
      <RestaurantLogin slug={slug} initialRestaurant={restaurant ?? undefined} />
    </AreaIntlProvider>
  );
}
