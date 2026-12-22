import { describe, expect, it, vi } from "vitest";
import {
  articlePackId,
  filterByAudience,
  loadHelpArticles,
  loadHelpPack,
  packsForAudiences,
  toHelpLocale,
} from "./content-loader";
import type { HelpArticle, HelpAudience } from "./types";

const fixtures = vi.hoisted(() => {
  const loaded: string[] = [];

  const make = (id: string, audience: HelpAudience[]): HelpArticle => ({
    id,
    audience,
    category: "daily-work",
    title: id,
    summary: "Resumen",
    body: [{ type: "p", text: "Texto" }],
  });

  return { loaded, make };
});

vi.mock("../content/es/diner", () => {
  fixtures.loaded.push("diner");

  return { default: [fixtures.make("diner.pay", ["diner"])] };
});

vi.mock("../content/es/waiter", () => {
  fixtures.loaded.push("waiter");

  return { default: [fixtures.make("waiter.close", ["waiter"])] };
});

vi.mock("../content/es/admin-setup", () => {
  fixtures.loaded.push("admin-setup");

  return { default: [fixtures.make("admin-setup.menu", ["admin"])] };
});

vi.mock("../content/es/troubleshooting", () => {
  fixtures.loaded.push("troubleshooting");

  return {
    default: [
      fixtures.make("troubleshooting.offline", ["diner", "waiter", "admin"]),
      fixtures.make("troubleshooting.printer", ["admin", "waiter"]),
      fixtures.make("troubleshooting.runbook", ["platform", "support"]),
    ],
  };
});

describe("packsForAudiences", () => {
  it("selects only the packs that serve the audiences, plus troubleshooting", () => {
    expect(packsForAudiences(["diner"])).toEqual(["diner", "troubleshooting"]);
    expect(packsForAudiences(["kitchen"])).toEqual(["waiter", "kitchen", "troubleshooting"]);
    expect(packsForAudiences(["admin"])).toEqual([
      "admin-setup",
      "admin-operations",
      "admin-payments",
      "troubleshooting",
    ]);
    expect(packsForAudiences(["support"])).toEqual(["platform", "troubleshooting"]);
    expect(packsForAudiences(["waiter", "cashier"])).toEqual([
      "waiter",
      "cashier",
      "troubleshooting",
    ]);
    expect(packsForAudiences([])).toEqual([]);
  });

  it("never selects the platform pack for a non-platform session", () => {
    for (const audience of ["diner", "waiter", "kitchen", "cashier", "supervisor", "admin"] as const) {
      expect(packsForAudiences([audience])).not.toContain("platform");
    }
  });
});

describe("filterByAudience", () => {
  it("keeps articles that share an audience", () => {
    const list = [
      fixtures.make("a", ["admin"]),
      fixtures.make("b", ["waiter", "admin"]),
      fixtures.make("c", ["diner"]),
    ];

    expect(filterByAudience(list, ["admin"]).map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(filterByAudience(list, [])).toEqual([]);
  });
});

describe("articlePackId", () => {
  it("reads the pack from the id prefix", () => {
    expect(articlePackId("admin-setup.menu")).toBe("admin-setup");
    expect(articlePackId("waiter.close-bill")).toBe("waiter");
    expect(articlePackId("nope.thing")).toBeNull();
    expect(articlePackId("waiter")).toBeNull();
    expect(articlePackId("")).toBeNull();
  });
});

describe("toHelpLocale", () => {
  it("defaults to Spanish", () => {
    expect(toHelpLocale("en")).toBe("en");
    expect(toHelpLocale("es")).toBe("es");
    expect(toHelpLocale("fr")).toBe("es");
  });
});

describe("loadHelpArticles", () => {
  it("loads only the packs for the audience and filters articles by audience", async () => {
    fixtures.loaded.length = 0;

    const articles = await loadHelpArticles("es", ["diner"]);

    expect(articles.map((entry) => entry.id)).toEqual([
      "diner.pay",
      "troubleshooting.offline",
    ]);
    expect(fixtures.loaded).not.toContain("waiter");
    expect(fixtures.loaded).not.toContain("admin-setup");
  });

  it("never returns platform runbooks to a non-platform audience", async () => {
    const articles = await loadHelpArticles("es", ["admin", "waiter"]);
    const ids = articles.map((entry) => entry.id);

    expect(ids).toContain("troubleshooting.printer");
    expect(ids).not.toContain("troubleshooting.runbook");
  });

  it("returns platform runbooks to platform audiences", async () => {
    const articles = await loadHelpArticles("es", ["support"]);

    expect(articles.map((entry) => entry.id)).toContain("troubleshooting.runbook");
  });

  it("loads each pack only once", async () => {
    await loadHelpPack("es", "waiter");
    await loadHelpPack("es", "waiter");

    expect(fixtures.loaded.filter((pack) => pack === "waiter")).toHaveLength(1);
  });

  it("resolves empty stubs for locales and packs without content", async () => {
    await expect(loadHelpArticles("en", ["kitchen"])).resolves.toEqual(
      expect.any(Array),
    );
  });
});
