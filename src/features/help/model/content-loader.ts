import {
  HELP_PACKS,
  HELP_PACK_AUDIENCES,
  type HelpArticle,
  type HelpAudience,
  type HelpPackId,
} from "./types";

export type HelpLocale = "es" | "en";

type PackLoader = () => Promise<{ default: HelpArticle[] }>;

export const HELP_PACK_LOADERS: Record<HelpLocale, Record<HelpPackId, PackLoader>> = {
  es: {
    diner: () => import("../content/es/diner"),
    waiter: () => import("../content/es/waiter"),
    kitchen: () => import("../content/es/kitchen"),
    cashier: () => import("../content/es/cashier"),
    supervisor: () => import("../content/es/supervisor"),
    "admin-setup": () => import("../content/es/admin-setup"),
    "admin-operations": () => import("../content/es/admin-operations"),
    "admin-payments": () => import("../content/es/admin-payments"),
    platform: () => import("../content/es/platform"),
    troubleshooting: () => import("../content/es/troubleshooting"),
  },
  en: {
    diner: () => import("../content/en/diner"),
    waiter: () => import("../content/en/waiter"),
    kitchen: () => import("../content/en/kitchen"),
    cashier: () => import("../content/en/cashier"),
    supervisor: () => import("../content/en/supervisor"),
    "admin-setup": () => import("../content/en/admin-setup"),
    "admin-operations": () => import("../content/en/admin-operations"),
    "admin-payments": () => import("../content/en/admin-payments"),
    platform: () => import("../content/en/platform"),
    troubleshooting: () => import("../content/en/troubleshooting"),
  },
};

const packCache = new Map<string, Promise<HelpArticle[]>>();

export function toHelpLocale(locale: string): HelpLocale {
  return locale === "en" ? "en" : "es";
}

export function packsForAudiences(
  audiences: readonly HelpAudience[],
): HelpPackId[] {
  return HELP_PACKS.filter((pack) =>
    HELP_PACK_AUDIENCES[pack].some((audience) => audiences.includes(audience)),
  );
}

export function filterByAudience(
  articles: readonly HelpArticle[],
  audiences: readonly HelpAudience[],
): HelpArticle[] {
  return articles.filter((article) =>
    article.audience.some((audience) => audiences.includes(audience)),
  );
}

export function articlePackId(articleId: string): HelpPackId | null {
  const [prefix, ...rest] = articleId.split(".");

  return rest.length === 0 ? null : (HELP_PACKS.find((pack) => pack === prefix) ?? null);
}

export function loadHelpPack(
  locale: HelpLocale,
  pack: HelpPackId,
): Promise<HelpArticle[]> {
  const key = `${locale}:${pack}`;
  const cached = packCache.get(key);

  if (cached) {
    return cached;
  }

  const pending = HELP_PACK_LOADERS[locale][pack]().then((module) => module.default);

  packCache.set(key, pending);
  pending.catch(() => packCache.delete(key));

  return pending;
}

export async function loadHelpArticles(
  locale: HelpLocale,
  audiences: readonly HelpAudience[],
): Promise<HelpArticle[]> {
  const packs = await Promise.all(
    packsForAudiences(audiences).map((pack) => loadHelpPack(locale, pack)),
  );

  return filterByAudience(packs.flat(), audiences);
}
