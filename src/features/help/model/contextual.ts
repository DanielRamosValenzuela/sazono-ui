import type { HelpArticle } from "./types";

export type RouteMatch = "exact" | "prefix";

const LOCALE_PREFIX = /^\/(es|en)(?=\/|$)/;

export function normalizePathname(pathname: string): string {
  const path = pathname.split(/[?#]/)[0].replace(LOCALE_PREFIX, "");
  const trimmed = path.length > 1 ? path.replace(/\/+$/, "") : path;

  return trimmed === "" ? "/" : trimmed;
}

function segmentsOf(path: string): string[] {
  return path.split("/").filter((segment) => segment !== "");
}

const PARAM_SEGMENT = /^\[[^\]/]+\]$/;

export function matchRoute(pattern: string, pathname: string): RouteMatch | null {
  const path = segmentsOf(normalizePathname(pathname));
  const wanted = segmentsOf(pattern);
  const isPrefix = wanted[wanted.length - 1] === "*";

  if (isPrefix) {
    wanted.pop();
  }

  if (isPrefix ? path.length < wanted.length : path.length !== wanted.length) {
    return null;
  }

  const matches = wanted.every(
    (segment, position) =>
      PARAM_SEGMENT.test(segment) || segment === path[position],
  );

  if (!matches) {
    return null;
  }

  return isPrefix && path.length > wanted.length ? "prefix" : "exact";
}

function specificity(pattern: string) {
  return segmentsOf(pattern).filter(
    (segment) => segment !== "*" && !PARAM_SEGMENT.test(segment),
  ).length;
}

export function getContextualArticles(
  pathname: string,
  articles: readonly HelpArticle[],
): HelpArticle[] {
  const ranked: { article: HelpArticle; rank: number; position: number }[] = [];

  articles.forEach((article, position) => {
    let rank = -1;

    for (const route of article.routes ?? []) {
      const match = matchRoute(route, pathname);

      if (match) {
        rank = Math.max(
          rank,
          (match === "exact" ? 100 : 0) + specificity(route),
        );
      }
    }

    if (rank >= 0) {
      ranked.push({ article, rank, position });
    }
  });

  return ranked
    .sort((left, right) => right.rank - left.rank || left.position - right.position)
    .map((entry) => entry.article);
}
