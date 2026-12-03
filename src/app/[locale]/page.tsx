import { setRequestLocale } from "next-intl/server";
import HomePage from "@/views/home";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("home", { descriptionKey: "homeDescription", publicPath: "", absoluteTitle: true });

export default async function LocaleHomePage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <HomePage />;
}
