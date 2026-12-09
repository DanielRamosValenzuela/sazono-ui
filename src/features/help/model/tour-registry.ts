import { matchRoute } from "./contextual";
import type { HelpTourEntry } from "./tour-types";
import type { HelpAudience } from "./types";

const loadPlatformRestaurants: HelpTourEntry["load"] = (locale) =>
  locale === "en"
    ? import("../content/tours/en/platform-restaurants").then((module) => module.default)
    : import("../content/tours/es/platform-restaurants").then((module) => module.default);

const loadPlatformSettings: HelpTourEntry["load"] = (locale) =>
  locale === "en"
    ? import("../content/tours/en/platform-settings").then((module) => module.default)
    : import("../content/tours/es/platform-settings").then((module) => module.default);

const PLATFORM_TEAM_AUDIENCES: HelpAudience[] = ["platform", "support"];

const loadFloor: HelpTourEntry["load"] = (locale) =>
  locale === "en"
    ? import("../content/tours/en/floor").then((module) => module.default)
    : import("../content/tours/es/floor").then((module) => module.default);

const loadKitchen: HelpTourEntry["load"] = (locale) =>
  locale === "en"
    ? import("../content/tours/en/kitchen").then((module) => module.default)
    : import("../content/tours/es/kitchen").then((module) => module.default);

const loadCaja: HelpTourEntry["load"] = (locale) =>
  locale === "en"
    ? import("../content/tours/en/caja").then((module) => module.default)
    : import("../content/tours/es/caja").then((module) => module.default);

const loadAdminOverview: HelpTourEntry["load"] = (locale) =>
  locale === "en"
    ? import("../content/tours/en/admin-overview").then((module) => module.default)
    : import("../content/tours/es/admin-overview").then((module) => module.default);

const loadMenuStudio: HelpTourEntry["load"] = (locale) =>
  locale === "en"
    ? import("../content/tours/en/menu-studio").then((module) => module.default)
    : import("../content/tours/es/menu-studio").then((module) => module.default);

const loadAdminTeam: HelpTourEntry["load"] = (locale) =>
  locale === "en"
    ? import("../content/tours/en/admin-team").then((module) => module.default)
    : import("../content/tours/es/admin-team").then((module) => module.default);

const ADMIN_TOURS: { id: string; route: string; load: HelpTourEntry["load"] }[] = [
  { id: "admin-overview", route: "/admin", load: loadAdminOverview },
  { id: "menu-studio", route: "/staff/menu", load: loadMenuStudio },
  { id: "admin-team", route: "/admin/team", load: loadAdminTeam },
];

const STAFF_TOURS: {
  id: string;
  route: string;
  audiences: HelpAudience[];
  load: HelpTourEntry["load"];
}[] = [
  {
    id: "floor",
    route: "/staff",
    audiences: ["waiter", "cashier", "supervisor", "admin"],
    load: loadFloor,
  },
  {
    id: "kitchen",
    route: "/staff/kitchen",
    audiences: ["kitchen", "supervisor", "admin"],
    load: loadKitchen,
  },
  {
    id: "caja",
    route: "/staff/caja",
    audiences: ["cashier", "supervisor", "admin"],
    load: loadCaja,
  },
];

const TOUR_ENTRIES: HelpTourEntry[] = [
  ...STAFF_TOURS.flatMap(({ audiences, ...tour }) =>
    audiences.map((audience) => ({ ...tour, audience })),
  ),
  ...ADMIN_TOURS.map((tour): HelpTourEntry => ({ ...tour, audience: "admin" })),
  ...["/admin/restaurants", "/admin"].flatMap((route) =>
    PLATFORM_TEAM_AUDIENCES.map((audience) => ({
      id: "platform-restaurants",
      audience,
      route,
      load: loadPlatformRestaurants,
    })),
  ),
  {
    id: "platform-settings",
    audience: "platform",
    route: "/admin/settings",
    load: loadPlatformSettings,
  },
];

export function registerTour(entry: HelpTourEntry) {
  const position = TOUR_ENTRIES.findIndex((current) => current.id === entry.id);

  if (position >= 0) {
    TOUR_ENTRIES[position] = entry;
  } else {
    TOUR_ENTRIES.push(entry);
  }
}

export function unregisterTour(id: string) {
  const position = TOUR_ENTRIES.findIndex((current) => current.id === id);

  if (position >= 0) {
    TOUR_ENTRIES.splice(position, 1);
  }
}

export function getTourById(id: string): HelpTourEntry | null {
  return TOUR_ENTRIES.find((entry) => entry.id === id) ?? null;
}

export function getTourForRoute(
  pathname: string,
  audiences: readonly HelpAudience[],
): HelpTourEntry | null {
  return (
    TOUR_ENTRIES.find(
      (entry) =>
        audiences.includes(entry.audience) && matchRoute(entry.route, pathname) !== null,
    ) ?? null
  );
}
