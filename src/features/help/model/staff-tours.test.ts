import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import en from "../../../../messages/en.json";
import es from "../../../../messages/es.json";
import { HELP_PACK_LOADERS, type HelpLocale } from "./content-loader";
import { getTourById, getTourForRoute } from "./tour-registry";
import type { HelpTour } from "./tour-types";
import type { HelpAudience } from "./types";

const SRC_ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const LOCALES: HelpLocale[] = ["es", "en"];

const STAFF_TOURS: {
  id: string;
  route: string;
  audiences: HelpAudience[];
  article: { pack: "waiter" | "kitchen" | "cashier"; id: string };
}[] = [
  {
    id: "floor",
    route: "/staff",
    audiences: ["waiter", "cashier", "supervisor", "admin"],
    article: { pack: "waiter", id: "waiter.floor-map" },
  },
  {
    id: "kitchen",
    route: "/staff/kitchen",
    audiences: ["kitchen", "supervisor", "admin"],
    article: { pack: "kitchen", id: "kitchen.read-the-board" },
  },
  {
    id: "caja",
    route: "/staff/caja",
    audiences: ["cashier", "supervisor", "admin"],
    article: { pack: "cashier", id: "cashier.open-cash-register" },
  },
];

const INFO_TIPS: { namespace: string; keys: string[] }[] = [
  { namespace: "CounterBoard", keys: ["infoVirtual", "infoGratuity"] },
  { namespace: "FloorConsole", keys: ["infoSplit"] },
  { namespace: "Discounts", keys: ["infoLimit"] },
  { namespace: "CardTerminals.charge", keys: ["infoStates"] },
  { namespace: "CashRegister", keys: ["infoMovement", "infoRequired"] },
  { namespace: "KitchenBoard", keys: ["infoTimer", "infoBadges"] },
];

function readSources(directory: string): string {
  return readdirSync(directory, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => readFileSync(join(directory, file), "utf8"))
    .join("\n");
}

function messageAt(messages: unknown, namespace: string, key: string): unknown {
  const scope = namespace
    .split(".")
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], messages);

  return (scope as Record<string, unknown> | undefined)?.[key];
}

async function loadTours(id: string): Promise<Record<HelpLocale, HelpTour>> {
  const entry = getTourById(id);

  expect(entry).not.toBeNull();

  const [spanish, english] = await Promise.all(LOCALES.map((locale) => entry!.load(locale)));

  return { es: spanish, en: english };
}

describe("staff tours registry", () => {
  it.each(STAFF_TOURS)("registers $id for its audiences on $route", ({ id, route, audiences }) => {
    for (const audience of audiences) {
      expect(getTourForRoute(route, [audience])?.id).toBe(id);
      expect(getTourForRoute(`/es${route}`, [audience])?.id).toBe(id);
      expect(getTourForRoute(`/en${route}/`, [audience])?.id).toBe(id);
    }
  });

  it("does not offer the staff tours to other audiences or routes", () => {
    expect(getTourForRoute("/staff", ["kitchen"])).toBeNull();
    expect(getTourForRoute("/staff/kitchen", ["waiter"])).toBeNull();
    expect(getTourForRoute("/staff/caja", ["waiter"])).toBeNull();
    expect(getTourForRoute("/staff", ["diner"])).toBeNull();
    expect(getTourForRoute("/staff/caja/otra", ["cashier"])).toBeNull();
  });

  it("returns the floor tour first for a person who is waiter and kitchen", () => {
    expect(getTourForRoute("/staff", ["waiter", "kitchen"])?.id).toBe("floor");
    expect(getTourForRoute("/staff/kitchen", ["waiter", "kitchen"])?.id).toBe("kitchen");
  });
});

describe("staff tours content", () => {
  const sources = readSources(SRC_ROOT);

  it.each(STAFF_TOURS)("$id has 3 to 4 short steps in both languages", async ({ id, route }) => {
    const tours = await loadTours(id);

    for (const locale of LOCALES) {
      const tour = tours[locale];

      expect(tour.id).toBe(id);
      expect(tour.route).toBe(route);
      expect(tour.steps.length).toBeGreaterThanOrEqual(3);
      expect(tour.steps.length).toBeLessThanOrEqual(4);

      for (const step of tour.steps) {
        expect(step.target).toMatch(/^[a-z0-9][a-z0-9_-]*$/i);
        expect(step.title.trim().length).toBeGreaterThan(0);
        expect(step.title.length).toBeLessThanOrEqual(32);
        expect(step.description.length).toBeLessThanOrEqual(260);
        expect(step.description.split(/(?<=[.!?])\s+/).length).toBeLessThanOrEqual(3);
        expect(step.description).not.toMatch(/[<>]/);
      }
    }

    expect(tours.en.steps.map((step) => step.target)).toEqual(
      tours.es.steps.map((step) => step.target),
    );
  });

  it.each(STAFF_TOURS)("$id anchors exist as data-tour attributes in the screens", async ({ id }) => {
    const tours = await loadTours(id);

    for (const step of tours.es.steps) {
      const anchor = new RegExp(`data-tour=(?:"${step.target}"|\\{[^}]*"${step.target}")`);

      expect(sources, step.target).toMatch(anchor);
    }
  });

  it.each(STAFF_TOURS)("$article.id links to the $id tour in both languages", async ({ id, article }) => {
    expect(getTourById(id)).not.toBeNull();

    for (const locale of LOCALES) {
      const articles = (await HELP_PACK_LOADERS[locale][article.pack]()).default;

      expect(articles.find((candidate) => candidate.id === article.id)?.tour).toBe(id);
    }
  });
});

describe("staff info tips", () => {
  const sources = readSources(SRC_ROOT);

  it.each(
    INFO_TIPS.flatMap(({ namespace, keys }) =>
      keys.map((key) => ({ name: `${namespace}.${key}`, namespace, key })),
    ),
  )(
    "$name has a label and a short text in es and en, and is used",
    ({ namespace, key }) => {
      for (const messages of [es, en]) {
        const label = messageAt(messages, namespace, `${key}Label`);
        const text = messageAt(messages, namespace, `${key}Text`);

        expect(typeof label).toBe("string");
        expect(typeof text).toBe("string");
        expect((label as string).trim().length).toBeGreaterThan(0);
        expect((text as string).length).toBeLessThanOrEqual(260);
        expect((text as string).split(/(?<=[.!?])\s+/).length).toBeLessThanOrEqual(2);
      }

      expect(sources).toContain(`t("${key}Label")`);
      expect(sources).toContain(`t("${key}Text")`);
    },
  );
});
