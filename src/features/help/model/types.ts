export const HELP_AUDIENCES = [
  "diner",
  "waiter",
  "kitchen",
  "cashier",
  "supervisor",
  "admin",
  "platform",
  "support",
] as const;

export type HelpAudience = (typeof HELP_AUDIENCES)[number];

export const HELP_CATEGORIES = [
  "getting-started",
  "daily-work",
  "orders-and-tables",
  "payments",
  "cash",
  "menu",
  "team",
  "printing",
  "reports",
  "account",
  "platform",
  "troubleshooting",
] as const;

export type HelpCategory = (typeof HELP_CATEGORIES)[number];

export type HelpBlock =
  | { type: "p"; text: string }
  | { type: "steps"; items: string[] }
  | { type: "list"; items: string[] }
  | { type: "tip"; text: string }
  | { type: "warning"; text: string }
  | { type: "link"; href: string; label: string };

export interface HelpArticle {
  id: string;
  audience: HelpAudience[];
  category: HelpCategory;
  title: string;
  summary: string;
  body: HelpBlock[];
  keywords?: string[];
  related?: string[];
  routes?: string[];
  tour?: string;
}

export const HELP_PACKS = [
  "diner",
  "waiter",
  "kitchen",
  "cashier",
  "supervisor",
  "admin-setup",
  "admin-operations",
  "admin-payments",
  "platform",
  "troubleshooting",
] as const;

export type HelpPackId = (typeof HELP_PACKS)[number];

export const HELP_PACK_AUDIENCES: Record<HelpPackId, HelpAudience[]> = {
  diner: ["diner"],
  waiter: ["waiter", "cashier", "kitchen", "supervisor"],
  kitchen: ["kitchen"],
  cashier: ["cashier"],
  supervisor: ["supervisor"],
  "admin-setup": ["admin"],
  "admin-operations": ["admin"],
  "admin-payments": ["admin"],
  platform: ["platform", "support"],
  troubleshooting: [
    "diner",
    "waiter",
    "kitchen",
    "cashier",
    "supervisor",
    "admin",
    "platform",
    "support",
  ],
};
