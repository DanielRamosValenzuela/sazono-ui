import { defineRouting } from "next-intl/routing";

const localeCookie = {
  name: "NEXT_LOCALE",
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 365,
};

export const routing = defineRouting({
  locales: ["es", "en"],
  defaultLocale: "es",
  localeCookie,
});

export type AppLocale = (typeof routing.locales)[number];
