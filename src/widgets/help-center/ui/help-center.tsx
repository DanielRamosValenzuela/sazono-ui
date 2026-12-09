"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import {
  defaultAudience,
  deriveAudiences,
  isHelpAudience,
  visibleAudienceTabs,
} from "@/features/help/model/audience";
import { loadHelpArticles, toHelpLocale } from "@/features/help/model/content-loader";
import { helpBackTarget, sanitizeBack } from "@/features/help/model/help-url";
import { groupByCategory, searchArticles } from "@/features/help/model/search";
import type { HelpArticle, HelpAudience } from "@/features/help/model/types";
import { Link } from "@/i18n/navigation";
import { useDebouncedValue } from "@/shared/lib/use-debounced-value";
import { TextInput } from "@/shared/ui/form-controls";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { TabBar, tabId } from "@/shared/ui/tab-bar";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import {
  ArticleDetails,
  ArticleView,
  HelpEmpty,
  HelpSkeleton,
} from "./help-articles";
import { writeHelpUrl } from "./help-urls";

const SEARCH_URL_DELAY_MS = 600;
const NO_ARTICLES: HelpArticle[] = [];
const BACK_TARGETS = {
  home: { href: "/", label: "backHome" },
  admin: { href: "/admin", label: "backAdmin" },
  staff: { href: "/staff", label: "backStaff" },
} as const;

function subscribeHydration(listener: () => void) {
  return useAdminSessionStore.persist.onFinishHydration(listener);
}

function useSessionHydrated() {
  return useSyncExternalStore(
    subscribeHydration,
    () => useAdminSessionStore.persist.hasHydrated(),
    () => false,
  );
}

type BrowseViewProps = {
  audience: HelpAudience;
  tabs: readonly HelpAudience[];
  locale: ReturnType<typeof toHelpLocale>;
  enabled: boolean;
  back: string | null;
  urlQuery: string;
};

function BrowseView({ audience, tabs, locale, enabled, back, urlQuery }: BrowseViewProps) {
  const t = useTranslations("Help");
  const [query, setQuery] = useState(urlQuery);
  const written = useRef(urlQuery);
  const debounced = useDebouncedValue(query.trim(), SEARCH_URL_DELAY_MS);
  const articlesQuery = useQuery({
    queryKey: ["help", "articles", locale, audience],
    queryFn: () => loadHelpArticles(locale, [audience]),
    enabled,
    staleTime: Infinity,
  });
  const articles = articlesQuery.data ?? NO_ARTICLES;
  const trimmed = query.trim();
  const results = useMemo(
    () => (trimmed ? searchArticles(articles, trimmed) : articles),
    [articles, trimmed],
  );
  const groups = useMemo(() => groupByCategory(articles), [articles]);

  useEffect(() => {
    if (urlQuery !== written.current) {
      written.current = urlQuery;
      setQuery(urlQuery);
    }
  }, [urlQuery]);

  useEffect(() => {
    if (debounced !== written.current) {
      written.current = debounced;
      writeHelpUrl({ q: debounced }, "replace");
    }
  }, [debounced]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    written.current = trimmed;
    writeHelpUrl({ q: trimmed }, "replace");
  };

  const reset = () => {
    written.current = "";
    setQuery("");
    writeHelpUrl({ q: null }, "replace");
  };

  const panelId = "help-panel";
  const tabLabel = (value: HelpAudience) => t(`audiences.${value}`);

  return (
    <div className="space-y-5">
      <form role="search" onSubmit={submit} className="flex gap-2">
        <TextInput
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchLabel")}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={80}
        />
        <Button type="submit" size="icon-lg" className="shrink-0 rounded-xl" aria-label={t("searchSubmit")}>
          <Search aria-hidden />
        </Button>
      </form>

      <TabBar
        tabs={tabs.map((value) => ({ id: value, label: tabLabel(value) }))}
        value={audience}
        onChange={(value) => writeHelpUrl({ audience: value, a: null }, "replace")}
        label={t("audienceLabel")}
        idPrefix="help-audience"
        panelId={panelId}
      />

      <div
        role="tabpanel"
        id={panelId}
        aria-labelledby={tabId("help-audience", audience)}
        className="space-y-4"
      >
        <p role="status" className="text-sm text-muted-foreground">
          {trimmed && !articlesQuery.isPending
            ? t("resultsCount", { count: results.length })
            : null}
        </p>

        {!enabled || articlesQuery.isPending ? (
          <HelpSkeleton />
        ) : articlesQuery.isError ? (
          <div role="alert" className="space-y-2 text-sm text-destructive">
            <p>{t("loadError")}</p>
            <button
              type="button"
              onClick={() => void articlesQuery.refetch()}
              className="min-h-11 cursor-pointer font-medium underline underline-offset-4"
            >
              {t("retry")}
            </button>
          </div>
        ) : articles.length === 0 ? (
          <HelpEmpty title={t("emptyTitle")} description={t("emptyDescription")} />
        ) : trimmed && results.length === 0 ? (
          <HelpEmpty
            title={t("noResultsTitle", { query: trimmed })}
            description={t("noResultsDescription")}
            onReset={reset}
          />
        ) : trimmed ? (
          <ul className="space-y-2">
            {results.map((article) => (
              <li key={article.id}>
                <ArticleDetails article={article} back={back} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="space-y-6">
            {groups.map(({ category, articles: inCategory }) => (
              <section key={category} aria-labelledby={`help-category-${category}`} className="space-y-2">
                <h2
                  id={`help-category-${category}`}
                  className="px-1 text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase"
                >
                  {t(`categories.${category}`)}
                </h2>
                <ul className="space-y-2">
                  {inCategory.map((article) => (
                    <li key={article.id}>
                      <ArticleDetails article={article} group={`${audience}-${category}`} back={back} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function HelpCenterContent() {
  const t = useTranslations("Help");
  const locale = toHelpLocale(useLocale());
  const params = useSearchParams();
  const hydrated = useSessionHydrated();
  const storedUser = useAdminSessionStore((state) => state.user);
  const user = hydrated ? storedUser : null;
  const audiences = useMemo(() => deriveAudiences(user), [user]);
  const tabs = useMemo(() => visibleAudienceTabs(audiences), [audiences]);
  const requested = params.get("audience");
  const audience =
    isHelpAudience(requested) && tabs.includes(requested)
      ? requested
      : defaultAudience(audiences);
  const articleId = params.get("a");
  const back = sanitizeBack(params.get("back"));
  const backTarget = helpBackTarget(user);

  return (
    <div className="min-h-screen pb-[max(4rem,var(--safe-bottom))]">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pt-[max(1rem,var(--safe-top))] sm:px-6">
        <Link
          href={back ?? BACK_TARGETS[backTarget].href}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {back ? t("back") : t(BACK_TARGETS[backTarget].label)}
        </Link>
        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl space-y-6 px-4 pt-6 outline-none sm:px-6"
      >
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-sm leading-6 text-muted-foreground">{t("subtitle")}</p>
        </div>

        {articleId ? (
          <ArticleView
            articleId={articleId}
            locale={locale}
            tabs={tabs}
            enabled={hydrated}
            back={back}
          />
        ) : (
          <BrowseView
            audience={audience}
            tabs={tabs}
            locale={locale}
            enabled={hydrated}
            back={back}
            urlQuery={params.get("q") ?? ""}
          />
        )}
      </main>
    </div>
  );
}

export function HelpCenter() {
  return (
    <Suspense fallback={<main id="main-content" tabIndex={-1} className="min-h-screen" />}>
      <HelpCenterContent />
    </Suspense>
  );
}
