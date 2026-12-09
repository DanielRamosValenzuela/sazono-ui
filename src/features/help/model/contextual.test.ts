import { describe, expect, it } from "vitest";
import { getContextualArticles, matchRoute, normalizePathname } from "./contextual";
import type { HelpArticle } from "./types";

function article(id: string, routes?: string[]): HelpArticle {
  return {
    id,
    audience: ["admin"],
    category: "menu",
    title: id,
    summary: "Resumen",
    body: [{ type: "p", text: "Texto" }],
    routes,
  };
}

describe("normalizePathname", () => {
  it("drops locale, query, hash and trailing slash", () => {
    expect(normalizePathname("/es/staff/kitchen/")).toBe("/staff/kitchen");
    expect(normalizePathname("/en")).toBe("/");
    expect(normalizePathname("/admin/team?x=1#top")).toBe("/admin/team");
    expect(normalizePathname("/")).toBe("/");
    expect(normalizePathname("/espacio")).toBe("/espacio");
  });
});

describe("matchRoute", () => {
  it("matches an exact path", () => {
    expect(matchRoute("/admin/billing", "/admin/billing")).toBe("exact");
    expect(matchRoute("/admin/billing", "/es/admin/billing/")).toBe("exact");
    expect(matchRoute("/admin/billing", "/admin/billing/extra")).toBeNull();
    expect(matchRoute("/admin/billing", "/admin")).toBeNull();
  });

  it("treats [param] segments as any single segment", () => {
    const pattern = "/admin/restaurants/[restaurantId]";

    expect(matchRoute(pattern, "/admin/restaurants/abc-123")).toBe("exact");
    expect(matchRoute(pattern, "/admin/restaurants")).toBeNull();
    expect(matchRoute(pattern, "/admin/restaurants/abc/edit")).toBeNull();
  });

  it("supports a trailing /* prefix", () => {
    expect(matchRoute("/staff/*", "/staff")).toBe("exact");
    expect(matchRoute("/staff/*", "/staff/kitchen")).toBe("prefix");
    expect(matchRoute("/staff/*", "/staff/menu/deep/path")).toBe("prefix");
    expect(matchRoute("/staff/*", "/admin/staff")).toBeNull();
    expect(matchRoute("/staff/*", "/staffing")).toBeNull();
  });

  it("matches the root", () => {
    expect(matchRoute("/", "/")).toBe("exact");
    expect(matchRoute("/", "/staff")).toBeNull();
  });
});

describe("getContextualArticles", () => {
  const exact = article("a.exact", ["/staff/kitchen"]);
  const prefix = article("a.prefix", ["/staff/*"]);
  const deepPrefix = article("a.deep", ["/staff/kitchen/*"]);
  const unrelated = article("a.other", ["/admin/team"]);
  const none = article("a.none");
  const several = article("a.several", ["/admin/team", "/staff/kitchen"]);
  const all = [prefix, unrelated, none, deepPrefix, several, exact];

  it("returns only articles whose routes match the path", () => {
    const ids = getContextualArticles("/admin/team", all).map((entry) => entry.id);

    expect(ids).toEqual(["a.other", "a.several"]);
  });

  it("puts exact matches before prefix matches and keeps input order on ties", () => {
    const ids = getContextualArticles("/staff/kitchen", all).map((entry) => entry.id);

    expect(ids).toEqual(["a.deep", "a.several", "a.exact", "a.prefix"]);
  });

  it("falls back to broad prefixes for deeper paths", () => {
    expect(
      getContextualArticles("/staff/printing", all).map((entry) => entry.id),
    ).toEqual(["a.prefix"]);
  });

  it("returns nothing when no article declares routes", () => {
    expect(getContextualArticles("/staff", [none])).toEqual([]);
    expect(getContextualArticles("/staff", [])).toEqual([]);
  });
});
