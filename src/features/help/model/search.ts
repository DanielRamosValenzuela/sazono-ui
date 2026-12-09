import {
  HELP_CATEGORIES,
  type HelpArticle,
  type HelpBlock,
  type HelpCategory,
} from "./types";

type ArticleIndex = {
  title: string;
  keywords: string;
  summary: string;
  body: string;
};

const WEIGHTS = {
  title: { word: 10, part: 6 },
  keywords: { word: 7, part: 4 },
  summary: { word: 4, part: 2 },
  body: { word: 1.5, part: 1 },
} as const;

const PHRASE_BONUS = 6;
const indexCache = new WeakMap<HelpArticle, ArticleIndex>();

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function tokenize(query: string): string[] {
  const normalized = normalizeText(query);

  return normalized === "" ? [] : Array.from(new Set(normalized.split(" ")));
}

export function blockText(block: HelpBlock): string {
  switch (block.type) {
    case "p":
    case "tip":
    case "warning":
      return block.text;
    case "steps":
    case "list":
      return block.items.join(" ");
    case "link":
      return block.label;
  }
}

export function articleBodyText(article: HelpArticle): string {
  return article.body.map(blockText).join(" ");
}

function indexOf(article: HelpArticle): ArticleIndex {
  const cached = indexCache.get(article);

  if (cached) {
    return cached;
  }

  const built: ArticleIndex = {
    title: ` ${normalizeText(article.title)}`,
    keywords: ` ${normalizeText((article.keywords ?? []).join(" "))}`,
    summary: ` ${normalizeText(article.summary)}`,
    body: ` ${normalizeText(articleBodyText(article))}`,
  };

  indexCache.set(article, built);

  return built;
}

function tokenScore(index: ArticleIndex, token: string): number {
  let best = 0;

  for (const field of Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]) {
    const haystack = index[field];

    if (haystack.includes(` ${token}`)) {
      best = Math.max(best, WEIGHTS[field].word);
    } else if (haystack.includes(token)) {
      best = Math.max(best, WEIGHTS[field].part);
    }
  }

  return best;
}

export function scoreArticle(article: HelpArticle, tokens: readonly string[]): number {
  if (tokens.length === 0) {
    return 0;
  }

  const index = indexOf(article);
  let total = 0;

  for (const token of tokens) {
    const score = tokenScore(index, token);

    if (score === 0) {
      return 0;
    }

    total += score;
  }

  if (tokens.length > 1 && index.title.includes(` ${tokens.join(" ")}`)) {
    total += PHRASE_BONUS;
  }

  return total;
}

export function searchArticles(
  articles: readonly HelpArticle[],
  query: string,
): HelpArticle[] {
  const tokens = tokenize(query);

  if (tokens.length === 0) {
    return [...articles];
  }

  return articles
    .map((article, position) => ({
      article,
      position,
      score: scoreArticle(article, tokens),
    }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score || left.position - right.position)
    .map((entry) => entry.article);
}

export function groupByCategory(
  articles: readonly HelpArticle[],
): { category: HelpCategory; articles: HelpArticle[] }[] {
  return HELP_CATEGORIES.map((category) => ({
    category,
    articles: articles.filter((article) => article.category === category),
  })).filter((group) => group.articles.length > 0);
}
