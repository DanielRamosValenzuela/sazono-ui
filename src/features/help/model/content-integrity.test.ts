import { describe, expect, it } from "vitest";
import { HELP_PACK_LOADERS, type HelpLocale } from "./content-loader";
import {
  HELP_AUDIENCES,
  HELP_CATEGORIES,
  HELP_PACKS,
  HELP_PACK_AUDIENCES,
  type HelpArticle,
  type HelpBlock,
  type HelpPackId,
} from "./types";

const LOCALES: readonly HelpLocale[] = ["es", "en"];
const MARKDOWN_HEADING = /^\s{0,3}#{1,6}\s/m;
const RAW_URL = /(https?:\/\/|www\.)/i;
const ID_PATTERN = /^[a-z0-9][a-z0-9._-]*$/;

type PackContent = Record<HelpLocale, HelpArticle[]>;
type AllContent = Record<HelpPackId, PackContent>;

function textsOf(block: HelpBlock): string[] {
  switch (block.type) {
    case "p":
    case "tip":
    case "warning":
      return [block.text];
    case "steps":
    case "list":
      return block.items;
    case "link":
      return [block.label];
    default:
      return [];
  }
}

function validateBlock(where: string, block: HelpBlock): string[] {
  const problems: string[] = [];
  const type = (block as { type?: string }).type;

  if (!["p", "tip", "warning", "steps", "list", "link"].includes(type ?? "")) {
    return [`${where}: unknown block type ${String(type)}`];
  }

  if (block.type === "steps" || block.type === "list") {
    if (!Array.isArray(block.items) || block.items.length === 0) {
      problems.push(`${where}: ${block.type} block has no items`);
    }
  }

  if (block.type === "link") {
    const href = block.href;

    if (typeof href !== "string" || !(/^\/(?!\/)/.test(href) || href.startsWith("https://"))) {
      problems.push(`${where}: link href must start with "/" or "https://" (${String(href)})`);
    }
  }

  for (const text of textsOf(block)) {
    if (typeof text !== "string" || text.trim() === "") {
      problems.push(`${where}: ${block.type} block has empty text`);
      continue;
    }

    if (MARKDOWN_HEADING.test(text)) {
      problems.push(`${where}: markdown heading inside text "${text.slice(0, 40)}"`);
    }

    if (RAW_URL.test(text)) {
      problems.push(`${where}: raw URL inside text "${text.slice(0, 40)}"`);
    }
  }

  return problems;
}

function validateArticle(
  pack: HelpPackId,
  locale: HelpLocale,
  article: HelpArticle,
  siblings: ReadonlySet<string>,
): string[] {
  const where = `${locale}/${pack}/${article.id}`;
  const problems: string[] = [];

  if (typeof article.id !== "string" || !ID_PATTERN.test(article.id)) {
    problems.push(`${where}: id has invalid characters`);
  }

  if (!article.id.startsWith(`${pack}.`) || article.id.length === pack.length + 1) {
    problems.push(`${where}: id must start with "${pack}." and have a name after it`);
  }

  if (!Array.isArray(article.audience) || article.audience.length === 0) {
    problems.push(`${where}: audience must be a non-empty list`);
  } else {
    for (const audience of article.audience) {
      if (!HELP_AUDIENCES.includes(audience)) {
        problems.push(`${where}: unknown audience ${String(audience)}`);
      } else if (!HELP_PACK_AUDIENCES[pack].includes(audience)) {
        problems.push(
          `${where}: audience ${audience} is not served by pack ${pack} (it would never load)`,
        );
      }
    }
  }

  if (!HELP_CATEGORIES.includes(article.category)) {
    problems.push(`${where}: unknown category ${String(article.category)}`);
  }

  for (const field of ["title", "summary"] as const) {
    const value = article[field];

    if (typeof value !== "string" || value.trim() === "") {
      problems.push(`${where}: ${field} is empty`);
    } else {
      if (MARKDOWN_HEADING.test(value)) {
        problems.push(`${where}: markdown heading inside ${field}`);
      }

      if (RAW_URL.test(value)) {
        problems.push(`${where}: raw URL inside ${field}`);
      }
    }
  }

  if (!Array.isArray(article.body) || article.body.length === 0) {
    problems.push(`${where}: body is empty`);
  } else {
    article.body.forEach((block, position) => {
      problems.push(...validateBlock(`${where} body[${position}]`, block));
    });
  }

  for (const keyword of article.keywords ?? []) {
    if (typeof keyword !== "string" || keyword.trim() === "") {
      problems.push(`${where}: empty keyword`);
    }
  }

  for (const related of article.related ?? []) {
    if (related === article.id) {
      problems.push(`${where}: related points to itself`);
    } else if (!siblings.has(related)) {
      problems.push(`${where}: related id ${related} does not exist in pack ${pack}`);
    }
  }

  for (const route of article.routes ?? []) {
    if (typeof route !== "string" || !route.startsWith("/")) {
      problems.push(`${where}: route must start with "/" (${String(route)})`);
    } else if (/^\/(es|en)(\/|$)/.test(route) || /[?#]/.test(route)) {
      problems.push(`${where}: route must be a path without locale, query or hash (${route})`);
    }
  }

  if (article.tour !== undefined && (typeof article.tour !== "string" || article.tour === "")) {
    problems.push(`${where}: tour must be a non-empty id`);
  }

  return problems;
}

function validateContent(content: AllContent): string[] {
  const problems: string[] = [];

  for (const pack of HELP_PACKS) {
    const ids = {} as Record<HelpLocale, Set<string>>;

    for (const locale of LOCALES) {
      const articles = content[pack][locale];

      ids[locale] = new Set(articles.map((article) => article.id));

      if (ids[locale].size !== articles.length) {
        problems.push(`${locale}/${pack}: duplicate ids inside the pack`);
      }

      for (const article of articles) {
        problems.push(...validateArticle(pack, locale, article, ids[locale]));
      }
    }

    for (const id of ids.es) {
      if (!ids.en.has(id)) {
        problems.push(`${pack}: ${id} exists in es but not in en`);
      }
    }

    for (const id of ids.en) {
      if (!ids.es.has(id)) {
        problems.push(`${pack}: ${id} exists in en but not in es`);
      }
    }
  }

  for (const locale of LOCALES) {
    const owner = new Map<string, HelpPackId>();

    for (const pack of HELP_PACKS) {
      for (const article of content[pack][locale]) {
        const previous = owner.get(article.id);

        if (previous && previous !== pack) {
          problems.push(`${locale}: id ${article.id} is used by packs ${previous} and ${pack}`);
        }

        owner.set(article.id, pack);
      }
    }
  }

  return problems;
}

async function loadAll(): Promise<AllContent> {
  const content = {} as AllContent;

  for (const pack of HELP_PACKS) {
    const [es, en] = await Promise.all(
      LOCALES.map((locale) => HELP_PACK_LOADERS[locale][pack]().then((module) => module.default)),
    );

    content[pack] = { es, en };
  }

  return content;
}

function empty(): AllContent {
  return Object.fromEntries(
    HELP_PACKS.map((pack) => [pack, { es: [], en: [] }]),
  ) as unknown as AllContent;
}

function good(id: string, overrides: Partial<HelpArticle> = {}): HelpArticle {
  return {
    id,
    audience: ["waiter"],
    category: "daily-work",
    title: "Cerrar la cuenta",
    summary: "Cobra la mesa.",
    body: [
      { type: "steps", items: ["Abre la mesa", "Pulsa Cobrar"] },
      { type: "link", href: "/staff", label: "Ir a la sala" },
    ],
    ...overrides,
  };
}

describe("help content integrity", () => {
  it("covers every pack with a loader for both locales", () => {
    for (const locale of LOCALES) {
      expect(Object.keys(HELP_PACK_LOADERS[locale]).sort()).toEqual([...HELP_PACKS].sort());
    }
  });

  it("keeps the real content valid and in parity between es and en", async () => {
    expect(validateContent(await loadAll())).toEqual([]);
  });
});

describe("content validator", () => {
  it("accepts a well formed pair of articles", () => {
    const content = empty();

    content.waiter.es = [good("waiter.close", { related: ["waiter.other"] }), good("waiter.other")];
    content.waiter.en = [good("waiter.close", { related: ["waiter.other"] }), good("waiter.other")];

    expect(validateContent(content)).toEqual([]);
  });

  it("flags ids that differ between locales", () => {
    const content = empty();

    content.waiter.es = [good("waiter.close"), good("waiter.only-es")];
    content.waiter.en = [good("waiter.close"), good("waiter.only-en")];

    expect(validateContent(content)).toEqual([
      "waiter: waiter.only-es exists in es but not in en",
      "waiter: waiter.only-en exists in en but not in es",
    ]);
  });

  it("flags ids without the pack prefix and ids shared across packs", () => {
    const content = empty();

    content.waiter.es = [good("kitchen.close")];
    content.waiter.en = [good("kitchen.close")];
    content.kitchen.es = [good("kitchen.close", { audience: ["kitchen"] })];
    content.kitchen.en = [good("kitchen.close", { audience: ["kitchen"] })];

    const problems = validateContent(content);

    expect(problems.some((problem) => problem.includes('id must start with "waiter."'))).toBe(true);
    expect(problems.some((problem) => problem.includes("is used by packs waiter and kitchen"))).toBe(
      true,
    );
  });

  it("flags bad audience, category, empty text and an audience the pack never serves", () => {
    const content = empty();
    const bad = good("waiter.bad", {
      audience: ["chef" as never, "admin"],
      category: "nope" as never,
      title: " ",
      summary: "",
      body: [],
    });

    content.waiter.es = [bad];
    content.waiter.en = [bad];

    const problems = validateContent(content).join("\n");

    expect(problems).toContain("unknown audience chef");
    expect(problems).toContain("audience admin is not served by pack waiter");
    expect(problems).toContain("unknown category nope");
    expect(problems).toContain("title is empty");
    expect(problems).toContain("summary is empty");
    expect(problems).toContain("body is empty");
  });

  it("flags related ids outside the pack and self references", () => {
    const content = empty();
    const article = good("waiter.close", { related: ["waiter.close", "kitchen.x"] });

    content.waiter.es = [article];
    content.waiter.en = [article];

    const problems = validateContent(content).join("\n");

    expect(problems).toContain("related points to itself");
    expect(problems).toContain("related id kitchen.x does not exist in pack waiter");
  });

  it("flags routes without a leading slash or with a locale", () => {
    const content = empty();
    const article = good("waiter.close", { routes: ["staff", "/es/staff", "/staff?x=1", "/staff/*"] });

    content.waiter.es = [article];
    content.waiter.en = [article];

    const problems = validateContent(content).filter((problem) => problem.includes("route"));

    expect(problems).toHaveLength(3 * 2);
  });

  it("flags markdown headings, raw URLs and unsafe link targets", () => {
    const content = empty();
    const article = good("waiter.close", {
      body: [
        { type: "p", text: "# Título" },
        { type: "p", text: "Mira https://ejemplo.cl ahora" },
        { type: "tip", text: "Visita www.ejemplo.cl" },
        { type: "link", href: "http://ejemplo.cl", label: "Inseguro" },
        { type: "link", href: "//ejemplo.cl", label: "Relativo" },
        { type: "link", href: "javascript:alert(1)", label: "Script" },
        { type: "link", href: "https://ejemplo.cl/ayuda", label: "Seguro" },
        { type: "link", href: "/ayuda?a=x", label: "Interno" },
        { type: "list", items: [] },
        { type: "steps", items: ["ok", " "] },
      ],
    });

    content.waiter.es = [article];
    content.waiter.en = [article];

    const problems = validateContent(content)
      .filter((problem) => problem.startsWith("es/"))
      .join("\n");

    expect(problems).toContain("markdown heading inside text");
    expect(problems).toContain("raw URL inside text \"Mira https://ejemplo.cl");
    expect(problems).toContain("raw URL inside text \"Visita www.ejemplo.cl");
    expect(problems).toContain("link href must start with");
    expect(problems.match(/link href must start with/g)).toHaveLength(3);
    expect(problems).toContain("list block has no items");
    expect(problems).toContain("steps block has empty text");
  });
});
