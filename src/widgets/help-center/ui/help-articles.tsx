"use client";

import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LifeBuoy, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { articlePackId, loadHelpPack, type HelpLocale } from "@/features/help/model/content-loader";
import type { HelpArticle, HelpAudience } from "@/features/help/model/types";
import { getSupportHref } from "@/shared/lib/support-contact";
import { EmptyState } from "@/shared/ui/empty-state";
import { HelpArticleBody } from "./help-article-body";
import { HelpLink } from "./help-urls";

const linkClass =
  "inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4";

export function HelpSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      <Skeleton className="h-14 w-full rounded-2xl" />
      <Skeleton className="h-14 w-full rounded-2xl" />
      <Skeleton className="h-14 w-full rounded-2xl" />
    </div>
  );
}

export function ContactSupport() {
  const t = useTranslations("Help");
  const href = getSupportHref();

  if (!href) {
    return <p className="text-sm text-muted-foreground">{t("contactFallback")}</p>;
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      <LifeBuoy className="mr-2 size-4" aria-hidden />
      {t("contactSupport")}
    </a>
  );
}

type NoResultsProps = {
  title: string;
  description: string;
  onReset?: () => void;
};

export function HelpEmpty({ title, description, onReset }: NoResultsProps) {
  const t = useTranslations("Help");

  return (
    <EmptyState
      icon={<SearchX className="text-muted-foreground" aria-hidden />}
      title={title}
      description={description}
      action={
        <div className="flex flex-col items-center gap-1">
          {onReset ? (
            <button type="button" onClick={onReset} className={`${linkClass} cursor-pointer`}>
              {t("clearSearch")}
            </button>
          ) : null}
          <ContactSupport />
        </div>
      }
    />
  );
}

type ArticleDetailsProps = {
  article: HelpArticle;
  group?: string;
  back: string | null;
};

export function ArticleDetails({ article, group, back }: ArticleDetailsProps) {
  const t = useTranslations("Help");

  return (
    <details
      name={group}
      className="group rounded-2xl border border-border/70 bg-card text-card-foreground"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 break-words">{article.title}</span>
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <div className="space-y-3 px-4 pb-4">
        <p className="text-sm leading-6 text-muted-foreground">{article.summary}</p>
        <HelpArticleBody blocks={article.body} />
        <HelpLink params={{ a: article.id }} back={back} className={linkClass}>
          {t("openArticle")}
        </HelpLink>
      </div>
    </details>
  );
}

type ArticleViewProps = {
  articleId: string;
  locale: HelpLocale;
  tabs: readonly HelpAudience[];
  enabled: boolean;
  back: string | null;
};

export function ArticleView({ articleId, locale, tabs, enabled, back }: ArticleViewProps) {
  const t = useTranslations("Help");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pack = articlePackId(articleId);
  const pending = useQuery({
    queryKey: ["help", "pack", locale, pack],
    queryFn: () => loadHelpPack(locale, pack!),
    enabled: enabled && pack !== null,
    staleTime: Infinity,
  });
  const article = pending.data?.find((entry) => entry.id === articleId);
  const allowed = article?.audience.some((audience) => tabs.includes(audience)) ?? false;
  const related = (article?.related ?? [])
    .map((id) => pending.data?.find((entry) => entry.id === id))
    .filter((entry): entry is HelpArticle => entry !== undefined);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [article?.id]);

  const backToList = (
    <HelpLink params={{ a: null }} back={back} className={linkClass}>
      {t("backToList")}
    </HelpLink>
  );

  if (pack !== null && pending.isError) {
    return (
      <div role="alert" className="space-y-2 text-sm text-destructive">
        <p>{t("loadError")}</p>
        <button
          type="button"
          onClick={() => void pending.refetch()}
          className="min-h-11 cursor-pointer font-medium underline underline-offset-4"
        >
          {t("retry")}
        </button>
      </div>
    );
  }

  if (pack !== null && pending.isPending) {
    return <HelpSkeleton />;
  }

  if (!article || !allowed) {
    return (
      <div className="space-y-4">
        <HelpEmpty
          title={t("articleNotFoundTitle")}
          description={t("articleNotFoundDescription")}
        />
        <div className="text-center">{backToList}</div>
      </div>
    );
  }

  return (
    <article className="space-y-5">
      {backToList}
      <div className="space-y-2">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="font-heading text-2xl font-bold tracking-tight outline-none"
        >
          {article.title}
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">{article.summary}</p>
      </div>
      <HelpArticleBody blocks={article.body} />
      {related.length > 0 ? (
        <nav aria-labelledby="help-related-title" className="space-y-1">
          <h3 id="help-related-title" className="text-sm font-semibold">
            {t("related")}
          </h3>
          <ul>
            {related.map((entry) => (
              <li key={entry.id}>
                <HelpLink params={{ a: entry.id }} back={back} className={linkClass}>
                  {entry.title}
                </HelpLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <div className="border-t border-border pt-3">
        <ContactSupport />
      </div>
    </article>
  );
}
