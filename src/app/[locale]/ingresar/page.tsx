import { setRequestLocale } from "next-intl/server";
import { FindRestaurant } from "@/widgets/find-restaurant";
import { pageMetadata } from "@/shared/config/page-metadata";

type IngresarPageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("login", { publicPath: "/ingresar" });

export default async function IngresarPage({ params }: IngresarPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <FindRestaurant />;
}
