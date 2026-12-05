import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Libre_Baskerville, Poppins } from "next/font/google";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AppProviders } from "@/app/providers/app-providers";
import { AreaIntlProvider } from "@/i18n/area-messages";
import { routing } from "@/i18n/routing";
import { appMetadata, appViewport } from "@/shared/config/app-metadata";
import { isCspEnabled } from "@/shared/config/content-security-policy";
import { ApiErrorBridge } from "@/shared/ui/api-error-bridge";
import { ThemeBootstrap } from "@/shared/ui/theme-bootstrap";
import { ServiceWorkerRegistration } from "@/shared/ui/service-worker-registration";
import "../globals.css";

const bodyFont = Poppins({
  variable: "--font-body-source",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const displayFont = Libre_Baskerville({
  variable: "--font-heading-source",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const monoFont = IBM_Plex_Mono({
  variable: "--font-mono-source",
  subsets: ["latin"],
  weight: ["400", "500"],
  preload: false,
});

export const metadata: Metadata = appMetadata;
export const viewport: Viewport = appViewport;

type LocaleLayoutProps = Readonly<{
  children: React.ReactNode;
  params: Promise<{
    locale: string;
  }>;
}>;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const nonce = isCspEnabled()
    ? ((await headers()).get("x-nonce") ?? undefined)
    : undefined;
  const tShared = await getTranslations({ locale, namespace: "Shared" });

  return (
    <html
      lang={locale}
      data-theme="light"
      data-scroll-behavior="smooth"
      className={`${bodyFont.variable} ${displayFont.variable} ${monoFont.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeBootstrap nonce={nonce} />
      </head>
      <body className="min-h-full flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
        >
          {tShared("skipToContent")}
        </a>
        <ServiceWorkerRegistration />
        <AppProviders>
          <AreaIntlProvider area="base">
            <ApiErrorBridge />
            {children}
          </AreaIntlProvider>
        </AppProviders>
      </body>
    </html>
  );
}
