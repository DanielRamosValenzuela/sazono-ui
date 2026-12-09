export type PlatformNavEntry = {
  href: string;
  labelKey: string;
  exact?: boolean;
  ownerOnly?: boolean;
};

export const PLATFORM_NAV: readonly PlatformNavEntry[] = [
  { href: "/admin", labelKey: "navOverview", exact: true },
  { href: "/admin/restaurants", labelKey: "navRestaurants" },
  { href: "/admin/leads", labelKey: "navLeads" },
  { href: "/admin/billing", labelKey: "navBilling", ownerOnly: true },
  { href: "/admin/settings", labelKey: "navSettings", ownerOnly: true },
  { href: "/admin/system", labelKey: "navSystem" },
  { href: "/admin/platform-team", labelKey: "navPlatformTeam", ownerOnly: true },
];

export function platformNavFor(isOwner: boolean): PlatformNavEntry[] {
  return PLATFORM_NAV.filter((entry) => isOwner || !entry.ownerOnly);
}
