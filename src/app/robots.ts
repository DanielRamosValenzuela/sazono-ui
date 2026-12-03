import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { siteUrl } from "@/shared/config/page-metadata";

export default function robots(): MetadataRoute.Robots {
  const allow = [
    "/_next/static/",
    ...routing.locales.flatMap((locale) => [
      `/${locale}$`,
      `/${locale}/privacidad`,
      `/${locale}/terminos`,
    ]),
  ];

  return {
    rules: [{ userAgent: "*", allow, disallow: "/" }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
