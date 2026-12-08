import type {
  SystemCheck,
  SystemCheckLevel,
} from "@/shared/types/platform-settings";

const GROUP_ORDER = ["mail", "security", "payments", "push", "printing"];
const DETAIL_KEYS = ["pending", "failed", "count", "source"] as const;

export type DetailKey = (typeof DETAIL_KEYS)[number];
export type DetailEntry = { key: DetailKey; value: string | number | boolean };
export type CheckGroup = { group: string; checks: SystemCheck[] };
export type StatusSummary = {
  total: number;
  ok: number;
  warning: number;
  off: number;
};

export function normalizeLevel(level: string): SystemCheckLevel {
  return level === "ok" || level === "warning" ? level : "off";
}

export function groupChecks(checks: SystemCheck[]): CheckGroup[] {
  const groups = new Map<string, SystemCheck[]>();

  for (const check of checks) {
    groups.set(check.group, [...(groups.get(check.group) ?? []), check]);
  }

  const rank = (group: string) => {
    const index = GROUP_ORDER.indexOf(group);

    return index === -1 ? GROUP_ORDER.length : index;
  };

  return [...groups.entries()]
    .map(([group, entries]) => ({ group, checks: entries }))
    .sort((left, right) => rank(left.group) - rank(right.group));
}

export function summarizeChecks(checks: SystemCheck[]): StatusSummary {
  const summary: StatusSummary = {
    total: checks.length,
    ok: 0,
    warning: 0,
    off: 0,
  };

  for (const check of checks) {
    summary[normalizeLevel(check.level)] += 1;
  }

  return summary;
}

export function visibleDetails(check: SystemCheck): DetailEntry[] {
  const detail = check.detail ?? {};
  const entries: DetailEntry[] = [];

  for (const key of DETAIL_KEYS) {
    const value = detail[key];

    if (value !== null && value !== undefined) {
      entries.push({ key, value });
    }
  }

  return entries;
}
