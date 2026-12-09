import { describe, expect, it } from "vitest";
import {
  articleBodyText,
  groupByCategory,
  normalizeText,
  searchArticles,
  tokenize,
} from "./search";
import type { HelpArticle } from "./types";

function article(id: string, overrides: Partial<HelpArticle> = {}): HelpArticle {
  return {
    id,
    audience: ["waiter"],
    category: "daily-work",
    title: id,
    summary: "Resumen general",
    body: [{ type: "p", text: "Texto de la guía" }],
    ...overrides,
  };
}

describe("normalizeText", () => {
  it("strips accents, case and punctuation", () => {
    expect(normalizeText("¿Cómo CIERRO la Cuenta?")).toBe("como cierro la cuenta");
    expect(normalizeText("Añadir niño")).toBe("anadir nino");
  });
});

describe("tokenize", () => {
  it("returns unique normalized tokens", () => {
    expect(tokenize("  Cuenta, cuenta   dividida ")).toEqual(["cuenta", "dividida"]);
    expect(tokenize("   ")).toEqual([]);
  });
});

describe("searchArticles", () => {
  const close = article("waiter.close", {
    title: "Cerrar la cuenta de una mesa",
    keywords: ["cobrar", "pagar"],
    summary: "Cobra y cierra una mesa.",
    body: [{ type: "steps", items: ["Abre la mesa", "Pulsa Cobrar"] }],
  });
  const printer = article("waiter.printer", {
    title: "La impresora no imprime",
    keywords: ["comanda"],
    summary: "Qué revisar si no sale la comanda.",
    body: [{ type: "p", text: "Revisa que la cuenta de la mesa esté abierta." }],
  });
  const split = article("waiter.split", {
    title: "Dividir la cuenta",
    summary: "Reparte la cuenta entre varias personas.",
    body: [{ type: "p", text: "Elige dividir en partes iguales." }],
  });
  const all = [printer, split, close];

  it("ignores accents and case in both the query and the content", () => {
    expect(searchArticles(all, "CUENTA").map((entry) => entry.id)).toContain("waiter.close");
    expect(searchArticles(all, "que revisar").map((entry) => entry.id)).toEqual([
      "waiter.printer",
    ]);
    expect(searchArticles(all, "imprimé").map((entry) => entry.id)).toEqual([
      "waiter.printer",
    ]);
    expect(searchArticles(all, "IMPRESÓRA").map((entry) => entry.id)).toEqual([
      "waiter.printer",
    ]);
  });

  it("ranks title over keywords over summary over body", () => {
    const body = article("x.body", { body: [{ type: "p", text: "Revisa la cuenta" }] });
    const summary = article("x.summary", { summary: "Sobre la cuenta" });
    const keyword = article("x.keyword", { keywords: ["cuenta"] });
    const title = article("x.title", { title: "La cuenta" });

    expect(
      searchArticles([body, summary, keyword, title], "cuenta").map((entry) => entry.id),
    ).toEqual(["x.title", "x.keyword", "x.summary", "x.body"]);
  });

  it("requires every token to match somewhere", () => {
    expect(searchArticles(all, "cuenta dividir").map((entry) => entry.id)).toEqual([
      "waiter.split",
    ]);
    expect(searchArticles(all, "cuenta inexistente")).toEqual([]);
  });

  it("matches word prefixes and partial words", () => {
    expect(searchArticles(all, "impres").map((entry) => entry.id)).toEqual([
      "waiter.printer",
    ]);
  });

  it("prefers an exact phrase in the title", () => {
    const phrase = article("waiter.phrase", { title: "Cerrar cuenta" });
    const scattered = article("waiter.scattered", { title: "Cuenta que se puede cerrar" });

    expect(
      searchArticles([scattered, phrase], "cerrar cuenta").map((entry) => entry.id),
    ).toEqual(["waiter.phrase", "waiter.scattered"]);
  });

  it("returns every article untouched for an empty query and keeps ties stable", () => {
    expect(searchArticles(all, "  ")).toEqual(all);

    const first = article("a.first", { title: "Mesa libre" });
    const second = article("a.second", { title: "Mesa ocupada" });

    expect(searchArticles([first, second], "mesa").map((entry) => entry.id)).toEqual([
      "a.first",
      "a.second",
    ]);
  });

  it("searches the text of every block type", () => {
    const rich = article("waiter.rich", {
      title: "Guía",
      body: [
        { type: "tip", text: "Truco secreto" },
        { type: "warning", text: "Cuidado con el duplicado" },
        { type: "list", items: ["uno", "elemento especial"] },
        { type: "link", href: "/staff", label: "Ir a la sala" },
      ],
    });

    expect(articleBodyText(rich)).toContain("elemento especial");

    for (const query of ["secreto", "duplicado", "especial", "sala"]) {
      expect(searchArticles([rich], query)).toEqual([rich]);
    }
  });
});

describe("groupByCategory", () => {
  it("orders groups by category and skips empty ones", () => {
    const groups = groupByCategory([
      article("a", { category: "payments" }),
      article("b", { category: "getting-started" }),
      article("c", { category: "payments" }),
    ]);

    expect(groups.map((group) => group.category)).toEqual(["getting-started", "payments"]);
    expect(groups[1].articles.map((entry) => entry.id)).toEqual(["a", "c"]);
  });
});
