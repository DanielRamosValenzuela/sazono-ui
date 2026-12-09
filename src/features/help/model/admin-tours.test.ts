import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../../../../messages/en.json";
import es from "../../../../messages/es.json";
import { HELP_PACK_LOADERS, type HelpLocale } from "./content-loader";
import { getTourById, getTourForRoute } from "./tour-registry";
import { tourSelector } from "./tour-steps";

const ADMIN_TOURS = [
  { id: "admin-overview", route: "/admin", pack: "admin-setup", article: "admin-setup.setup-checklist" },
  { id: "menu-studio", route: "/staff/menu", pack: "admin-operations", article: "admin-operations.menu-add-category-product" },
  { id: "admin-team", route: "/admin/team", pack: "admin-setup", article: "admin-setup.add-staff" },
] as const;

const INFO_TIPS = [
  { namespace: "AdminStaff", keys: ["roleTip"] },
  { namespace: "AdminStaff.credentials", keys: ["pinTip"] },
  { namespace: "AdminPayments", keys: ["statusTip", "environmentTip"] },
  { namespace: "AdminPrinting", keys: ["routingTip", "devices.pairTip"] },
  { namespace: "Reports", keys: ["businessDayTip", "filtersTip"] },
  { namespace: "AdminBranch", keys: ["quotaTip"] },
  { namespace: "TaxInvoicing", keys: ["retryTip"] },
] as const;

const LOCALES: HelpLocale[] = ["es", "en"];
const WIDGETS_DIR = join(process.cwd(), "src", "widgets");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);

    if (entry.isDirectory()) {
      return sourceFiles(path);
    }

    return path.endsWith(".tsx") ? [path] : [];
  });
}

function messageAt(messages: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], messages);
}

function allWidgetSources(): string {
  return sourceFiles(WIDGETS_DIR)
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
}

function anchorsInWidgets(): Set<string> {
  const anchors = new Set<string>();

  for (const file of sourceFiles(WIDGETS_DIR)) {
    for (const match of readFileSync(file, "utf8").matchAll(/data-tour="([^"]+)"/g)) {
      anchors.add(match[1]);
    }
  }

  return anchors;
}

describe("admin tours: registry", () => {
  it.each(ADMIN_TOURS)("serves $id at $route to admins in any locale prefix", ({ id, route }) => {
    expect(getTourForRoute(route, ["admin"])?.id).toBe(id);
    expect(getTourForRoute(`/es${route}`, ["admin"])?.id).toBe(id);
    expect(getTourForRoute(`/en${route}/`, ["supervisor", "admin"])?.id).toBe(id);
  });

  it.each(ADMIN_TOURS)("does not offer $id to other audiences", ({ id, route }) => {
    expect(getTourForRoute(route, ["waiter", "cashier", "kitchen", "diner"])?.id).not.toBe(id);
    expect(getTourForRoute(route, ["platform", "support"])?.id).not.toBe(id);
  });

  it("keeps the overview tour out of the other admin screens", () => {
    expect(getTourForRoute("/admin/payments", ["admin"])?.id).not.toBe("admin-overview");
    expect(getTourForRoute("/admin/team", ["admin"])?.id).not.toBe("admin-overview");
  });

  it.each(ADMIN_TOURS)("registers $id for the admin audience", ({ id, route }) => {
    expect(getTourById(id)).toMatchObject({ id, route, audience: "admin" });
  });
});

describe("admin tours: content", () => {
  const anchors = anchorsInWidgets();

  it.each(ADMIN_TOURS)("$id matches its registry entry in both locales", async ({ id, route }) => {
    const entry = getTourById(id)!;
    const [es, en] = await Promise.all(LOCALES.map((locale) => entry.load(locale)));

    for (const tour of [es, en]) {
      expect(tour.id).toBe(id);
      expect(tour.audience).toBe("admin");
      expect(tour.route).toBe(route);
    }

    expect(en.steps.map((step) => step.target)).toEqual(es.steps.map((step) => step.target));
  });

  it.each(ADMIN_TOURS)("$id has 3 to 4 short steps with a real anchor", async ({ id }) => {
    const entry = getTourById(id)!;

    for (const locale of LOCALES) {
      const { steps } = await entry.load(locale);

      expect(steps.length).toBeGreaterThanOrEqual(3);
      expect(steps.length).toBeLessThanOrEqual(4);

      for (const step of steps) {
        expect(tourSelector(step.target), `${id}/${locale}: ${step.target}`).not.toBeNull();
        expect(anchors.has(step.target), `${id}/${locale}: no data-tour="${step.target}"`).toBe(true);
        expect(step.title.trim()).not.toBe("");
        expect(step.title.length).toBeLessThanOrEqual(40);
        expect(step.description.trim()).not.toBe("");
        expect(step.description.split(/[.!?]\s/).length).toBeLessThanOrEqual(2);
      }
    }
  });
});

describe("admin tours: article links", () => {
  it.each(ADMIN_TOURS)("$article links to the $id tour in both languages", async ({ id, pack, article }) => {
    for (const locale of LOCALES) {
      const articles = (await HELP_PACK_LOADERS[locale][pack]()).default;

      expect(articles.find((candidate) => candidate.id === article)?.tour).toBe(id);
    }
  });
});

describe("admin info tips", () => {
  const sources = allWidgetSources();

  it.each(INFO_TIPS.flatMap(({ namespace, keys }) => keys.map((key) => ({ namespace, key }))))(
    "$namespace.$key has a label and a short text in es and en, and is used",
    ({ namespace, key }) => {
      for (const messages of [es, en]) {
        const label = messageAt(messages, `${namespace}.${key}Label`);
        const text = messageAt(messages, `${namespace}.${key}`);

        expect(typeof label).toBe("string");
        expect(typeof text).toBe("string");
        expect((label as string).trim().length).toBeGreaterThan(0);
        expect((text as string).length).toBeLessThanOrEqual(260);
        expect((text as string).split(/(?<=[.!?])\s+/).length).toBeLessThanOrEqual(2);
      }

      expect(sources).toContain(`t("${key}Label")`);
      expect(sources).toContain(`t("${key}")`);
    },
  );
});
