import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { publicEnv } from "@/shared/config/public-env";

export const siteUrl = (
  publicEnv.appUrl || "https://sazono-ui.vercel.app"
).replace(/\/+$/, "");

type PageMetadataParams = { params: Promise<{ locale: string }> };

type PageMetadataOptions = {
  namespace?: string;
  descriptionKey?: string;
  publicPath?: string;
  absoluteTitle?: boolean;
};

export function pageMetadata(key: string, options: PageMetadataOptions = {}) {
  const {
    namespace = "Meta",
    descriptionKey,
    publicPath,
    absoluteTitle = false,
  } = options;

  return async function generateMetadata({
    params,
  }: PageMetadataParams): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace });
    const title = t(key);
    const description = descriptionKey ? t(descriptionKey) : undefined;

    if (publicPath === undefined) {
      return {
        title,
        robots: { index: false, follow: false },
      };
    }

    const languages = Object.fromEntries(
      routing.locales.map((entry) => [entry, `/${entry}${publicPath}`]),
    );

    return {
      metadataBase: new URL(siteUrl),
      title: absoluteTitle ? { absolute: title } : title,
      description,
      alternates: { canonical: `/${locale}${publicPath}`, languages },
      openGraph: {
        title,
        description,
        url: `/${locale}${publicPath}`,
        siteName: "Sazono",
        locale,
        type: "website",
      },
      twitter: { card: "summary_large_image", title, description },
    };
  };
}
