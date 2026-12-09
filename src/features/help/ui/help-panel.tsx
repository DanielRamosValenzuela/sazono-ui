"use client";

import {
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { Popover } from "@base-ui/react/popover";
import { BookOpen, LifeBuoy, PlayCircle, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { AuthenticatedProfile } from "@/shared/types/auth";
import { BottomSheet } from "@/shared/ui/bottom-sheet";
import { TextInput } from "@/shared/ui/form-controls";
import { deriveAudiences } from "../model/audience";
import { loadHelpArticles, toHelpLocale } from "../model/content-loader";
import { getContextualArticles } from "../model/contextual";
import { useTourOutcome } from "../model/help-state";
import { useSupportHref } from "../model/use-support-href";
import { helpHref } from "../model/help-url";
import { getTourForRoute } from "../model/tour-registry";
import type { HelpTourEntry } from "../model/tour-types";
import { startTour } from "./lazy-tour";

const MAX_CONTEXTUAL_ARTICLES = 4;
const COARSE_QUERY = "(pointer: coarse)";
const TOUR_START_DELAY_MS = 150;

const itemClass =
  "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm font-medium transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none";

function subscribeCoarse(listener: () => void) {
  const query = window.matchMedia(COARSE_QUERY);

  query.addEventListener("change", listener);

  return () => query.removeEventListener("change", listener);
}

function usePointerCoarse() {
  return useSyncExternalStore(
    subscribeCoarse,
    () => window.matchMedia(COARSE_QUERY).matches,
    () => false,
  );
}

type TourButtonProps = {
  entry: HelpTourEntry;
  userId: string | null;
  onClose: () => void;
};

function TourButton({ entry, userId, onClose }: TourButtonProps) {
  const t = useTranslations("HelpPanel");
  const locale = toHelpLocale(useLocale());
  const outcome = useTourOutcome(userId, entry.id);

  const start = async () => {
    onClose();
    await new Promise((resolve) => setTimeout(resolve, TOUR_START_DELAY_MS));

    try {
      const result = await startTour(entry.id, {
        locale,
        userId,
        labels: {
          next: t("tour.next"),
          previous: t("tour.previous"),
          done: t("tour.done"),
          close: t("tour.close"),
          skip: t("tour.skip"),
          progress: t("tour.progress", {
            current: "{{current}}",
            total: "{{total}}",
          }),
        },
      });

      if (result === "unavailable") {
        toast.info(t("tourUnavailable"));
      }
    } catch {
      toast.error(t("tourError"));
    }
  };

  return (
    <button type="button" className={itemClass} onClick={() => void start()}>
      <PlayCircle className="size-4 shrink-0 text-primary" aria-hidden />
      {outcome === "completed" ? t("tourReplay") : t("tourStart")}
    </button>
  );
}

type HelpPanelBodyProps = {
  user: AuthenticatedProfile | null;
  titleId: string;
  onClose: () => void;
};

function HelpPanelBody({ user, titleId, onClose }: HelpPanelBodyProps) {
  const t = useTranslations("HelpPanel");
  const locale = toHelpLocale(useLocale());
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const audiences = useMemo(() => deriveAudiences(user), [user]);
  const articles = useQuery({
    queryKey: ["help", "articles", locale, audiences.join(",")],
    queryFn: () => loadHelpArticles(locale, audiences),
    staleTime: Infinity,
  });
  const contextual = useMemo(
    () =>
      getContextualArticles(pathname, articles.data ?? []).slice(
        0,
        MAX_CONTEXTUAL_ARTICLES,
      ),
    [articles.data, pathname],
  );
  const tour = getTourForRoute(pathname, audiences);
  const supportHref = useSupportHref(user);

  const search = (event: FormEvent) => {
    event.preventDefault();

    const trimmed = query.trim();

    onClose();
    router.push(helpHref({ q: trimmed, back: pathname }));
  };

  return (
    <div className="space-y-4">
      <h2 id={titleId} className="pr-10 font-heading text-lg font-bold">
        {t("title")}
      </h2>

      <form role="search" onSubmit={search} className="flex gap-2">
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
        <button
          type="submit"
          aria-label={t("searchSubmit")}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground outline-none transition-colors hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Search className="size-4" aria-hidden />
        </button>
      </form>

      <section aria-labelledby={`${titleId}-screen`}>
        <h3
          id={`${titleId}-screen`}
          className="px-2 pb-1 text-xs font-semibold text-muted-foreground"
        >
          {t("thisScreen")}
        </h3>
        {articles.isPending ? (
          <p className="px-2 py-1 text-sm text-muted-foreground">{t("loading")}</p>
        ) : articles.isError ? (
          <div role="alert" className="space-y-1 px-2 text-sm text-destructive">
            <p>{t("loadError")}</p>
            <button
              type="button"
              className="min-h-11 cursor-pointer font-medium underline underline-offset-4"
              onClick={() => void articles.refetch()}
            >
              {t("retry")}
            </button>
          </div>
        ) : contextual.length === 0 ? (
          <p className="px-2 py-1 text-sm text-muted-foreground">{t("none")}</p>
        ) : (
          <ul>
            {contextual.map((article) => (
              <li key={article.id}>
                <Link
                  href={helpHref({ a: article.id, back: pathname })}
                  className={itemClass}
                  onClick={onClose}
                >
                  <BookOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0">{article.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="space-y-0.5 border-t border-border pt-3">
        {tour ? (
          <TourButton entry={tour} userId={user?.profileId ?? null} onClose={onClose} />
        ) : null}
        <Link
          href={helpHref({ back: pathname })}
          className={itemClass}
          onClick={onClose}
        >
          <BookOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          {t("openCenter")}
        </Link>
        {supportHref ? (
          <a
            href={supportHref}
            target="_blank"
            rel="noopener noreferrer"
            className={itemClass}
          >
            <LifeBuoy className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            {t("contactSupport")}
          </a>
        ) : null}
      </div>
    </div>
  );
}

type HelpPanelProps = {
  user: AuthenticatedProfile | null;
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
};

export function HelpPanel({ user, anchorRef, onClose }: HelpPanelProps) {
  const titleId = useId();
  const coarse = usePointerCoarse();

  if (coarse) {
    return createPortal(
      <BottomSheet onClose={onClose} labelledBy={titleId}>
        <HelpPanelBody user={user} titleId={titleId} onClose={onClose} />
      </BottomSheet>,
      document.body,
    );
  }

  return (
    <Popover.Root
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <Popover.Portal>
        <Popover.Positioner
          anchor={anchorRef}
          side="bottom"
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-50"
        >
          <Popover.Popup
            aria-labelledby={titleId}
            finalFocus={anchorRef}
            className="max-h-[min(34rem,calc(100dvh-6rem))] w-96 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-lg outline-none"
          >
            <HelpPanelBody user={user} titleId={titleId} onClose={onClose} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
