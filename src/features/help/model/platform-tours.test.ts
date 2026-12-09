import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { deriveAudiences } from "./audience";
import { getTourById, getTourForRoute } from "./tour-registry";
import { tourSelector } from "./tour-steps";
import type { HelpLocale } from "./content-loader";
import type { HelpTour } from "./tour-types";
import type { AuthenticatedProfile } from "@/shared/types/auth";

const LOCALES: HelpLocale[] = ["es", "en"];
const PLATFORM_TOURS = ["platform-restaurants", "platform-settings"];
const SRC = fileURLToPath(new URL("../../../", import.meta.url));

function platformProfile(platformRole?: "OWNER" | "SUPPORT"): AuthenticatedProfile {
  return {
    profileType: "platform_admin",
    ...(platformRole ? { platformRole } : {}),
    branchRoles: [],
  } as unknown as AuthenticatedProfile;
}

function restaurantAdmin(): AuthenticatedProfile {
  return {
    profileType: "staff",
    isRestaurantOwner: true,
    branchRoles: [{ branchId: "b1", role: "ADMIN" }],
  } as unknown as AuthenticatedProfile;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);

    return statSync(path).isDirectory()
      ? sourceFiles(path)
      : /\.tsx?$/.test(name) && !name.endsWith(".test.ts")
        ? [path]
        : [];
  });
}

const anchorSources = ["widgets", "features"]
  .flatMap((folder) => sourceFiles(join(SRC, folder)))
  .map((file) => readFileSync(file, "utf8"))
  .join("\n");

function resolve(profile: AuthenticatedProfile, pathname: string) {
  return getTourForRoute(pathname, deriveAudiences(profile))?.id ?? null;
}

describe("platform tours: route and audience resolution", () => {
  it("offers the restaurants tour on the directory and the overview, with or without the locale prefix", () => {
    for (const profile of [platformProfile("OWNER"), platformProfile("SUPPORT"), platformProfile()]) {
      expect(resolve(profile, "/admin/restaurants")).toBe("platform-restaurants");
      expect(resolve(profile, "/es/admin/restaurants")).toBe("platform-restaurants");
      expect(resolve(profile, "/en/admin")).toBe("platform-restaurants");
    }
  });

  it("does not offer it on a restaurant detail or other platform screens", () => {
    const owner = platformProfile("OWNER");

    expect(resolve(owner, "/admin/restaurants/abc")).toBeNull();
    expect(resolve(owner, "/admin/leads")).toBeNull();
    expect(resolve(owner, "/admin/system")).toBeNull();
  });

  it("offers the settings tour only to owners, never to support", () => {
    expect(resolve(platformProfile("OWNER"), "/admin/settings")).toBe("platform-settings");
    expect(resolve(platformProfile(), "/es/admin/settings")).toBe("platform-settings");
    expect(resolve(platformProfile("SUPPORT"), "/admin/settings")).toBeNull();
  });

  it("keeps platform tours away from restaurant sessions and signed-out visitors", () => {
    expect(resolve(restaurantAdmin(), "/admin")).not.toBe("platform-restaurants");
    expect(resolve(restaurantAdmin(), "/admin/settings")).toBeNull();
    expect(getTourForRoute("/admin/restaurants", ["diner"])).toBeNull();
  });

  it("lets every entry of a tour share one loader, so the saved outcome is per tour id", () => {
    for (const id of PLATFORM_TOURS) {
      const first = getTourById(id);

      expect(first).not.toBeNull();

      for (const [route, audiences] of [
        ["/admin/restaurants", ["support"]],
        ["/admin", ["platform", "support"]],
      ] as const) {
        const entry = getTourForRoute(route, audiences);

        if (entry?.id === id) {
          expect(entry.load).toBe(first?.load);
        }
      }
    }
  });
});

describe("platform tours: content", () => {
  for (const id of PLATFORM_TOURS) {
    for (const locale of LOCALES) {
      it(`${id} (${locale}) has 3 to 4 short steps with valid anchors that exist in the widgets`, async () => {
        const tour: HelpTour = await getTourById(id)!.load(locale);

        expect(tour.id).toBe(id);
        expect(tour.steps.length).toBeGreaterThanOrEqual(3);
        expect(tour.steps.length).toBeLessThanOrEqual(4);

        for (const step of tour.steps) {
          expect(tourSelector(step.target)).not.toBeNull();
          expect(anchorSources).toContain(`data-tour="${step.target}"`);
          expect(step.title.trim().length).toBeGreaterThan(0);
          expect(step.title.length).toBeLessThanOrEqual(40);
          expect(step.description.trim().length).toBeGreaterThan(0);
          expect(step.description.length).toBeLessThanOrEqual(220);
        }
      });
    }

    it(`${id} has the same anchors in es and en`, async () => {
      const [es, en] = await Promise.all(LOCALES.map((locale) => getTourById(id)!.load(locale)));

      expect(es.steps.map((step) => step.target)).toEqual(en.steps.map((step) => step.target));
    });
  }
});
