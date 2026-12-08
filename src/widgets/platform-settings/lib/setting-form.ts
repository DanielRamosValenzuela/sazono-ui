import { ApiError } from "@/shared/api/http-client";
import type {
  SettingChange,
  SettingItem,
  SettingValue,
} from "@/shared/types/platform-settings";

export const SETTINGS_QUERY_KEY = ["admin", "settings", "list"] as const;
export const SETTINGS_HISTORY_KEY = ["admin", "settings", "history"] as const;
export const REASON_MIN = 10;
export const REASON_MAX = 500;
export const MIN_VERSION_KEY = "staffApp.minVersionCode";
export const INHERIT_DRAFT = "inherit";

const GROUP_ORDER = ["mail", "staffApp", "realtime"];
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const KNOWN_RULES = new Set([
  "blank",
  "https_required",
  "invalid_url",
  "max_items",
  "invalid_email",
  "out_of_range",
  "not_integer",
  "header_injection",
  "invalid_characters",
  "too_long",
  "invalid_type",
]);
const KNOWN_ERROR_CODES = new Set([
  "SETTING_REASON_REQUIRED",
  "SETTING_UNKNOWN",
  "SETTING_DUPLICATE_KEY",
  "PLATFORM_ADMIN_INACTIVE",
]);

export type SettingGroupEntry = { group: string; items: SettingItem[] };

export function groupSettings(items: SettingItem[]): SettingGroupEntry[] {
  const groups = new Map<string, SettingItem[]>();

  for (const item of items) {
    groups.set(item.group, [...(groups.get(item.group) ?? []), item]);
  }

  const rank = (group: string) => {
    const index = GROUP_ORDER.indexOf(group);

    return index === -1 ? GROUP_ORDER.length : index;
  };

  return [...groups.entries()]
    .map(([group, entries]) => ({ group, items: entries }))
    .sort((left, right) => rank(left.group) - rank(right.group));
}

export function localizedText(
  item: SettingItem,
  field: "label" | "description",
  locale: string
) {
  const english = locale.startsWith("en");

  if (field === "label") {
    return (english ? item.labelEn : item.labelEs) || item.key;
  }

  return (english ? item.descriptionEn : item.descriptionEs) || "";
}

export function fallbackValue(item: SettingItem): SettingValue {
  return item.envValue ?? item.defaultValue ?? null;
}

export type ValueLabels = { empty: string; on: string; off: string };

export function formatSettingValue(value: unknown, labels: ValueLabels) {
  if (value === null || value === undefined || value === "") {
    return labels.empty;
  }

  if (typeof value === "boolean") {
    return value ? labels.on : labels.off;
  }

  if (Array.isArray(value)) {
    return value.length === 0 ? labels.empty : value.join(", ");
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

export function draftFromItem(item: SettingItem) {
  if (item.type === "boolean") {
    return item.source === "db" ? String(item.value === true) : INHERIT_DRAFT;
  }

  if (Array.isArray(item.value)) {
    return item.value.join("\n");
  }

  return item.value === null || item.value === undefined
    ? ""
    : String(item.value);
}

export type DraftResult =
  | { ok: true; value: unknown }
  | { ok: false; rule: string };

const fail = (rule: string): DraftResult => ({ ok: false, rule });

function parseText(item: SettingItem, raw: string): DraftResult {
  const value = raw.trim();

  if (value.length === 0) {
    return fail("blank");
  }

  if (/[\r\n]/.test(value)) {
    return fail("header_injection");
  }

  const { maxLength } = item.constraints;

  if (maxLength !== undefined && value.length > maxLength) {
    return fail("too_long");
  }

  if (item.type === "email" && !EMAIL_PATTERN.test(value)) {
    return fail("invalid_email");
  }

  if (item.type === "url") {
    let url: URL;

    try {
      url = new URL(value);
    } catch {
      return fail("invalid_url");
    }

    if (item.constraints.httpsOnly && url.protocol !== "https:") {
      return fail("https_required");
    }
  }

  return { ok: true, value };
}

function parseEmailList(item: SettingItem, raw: string): DraftResult {
  const addresses = [
    ...new Set(
      raw
        .split(/[\s,;]+/)
        .map((address) => address.trim().toLowerCase())
        .filter((address) => address.length > 0)
    ),
  ];
  const { maxItems } = item.constraints;

  if (maxItems !== undefined && addresses.length > maxItems) {
    return fail("max_items");
  }

  if (addresses.some((address) => !EMAIL_PATTERN.test(address))) {
    return fail("invalid_email");
  }

  return { ok: true, value: addresses };
}

function parseInteger(item: SettingItem, raw: string): DraftResult {
  const text = raw.trim();

  if (text.length === 0) {
    return fail("blank");
  }

  if (!/^-?\d+([.,]\d+)?$/.test(text)) {
    return fail("invalid_type");
  }

  const number = Number(text.replace(",", "."));

  if (!Number.isInteger(number)) {
    return fail("not_integer");
  }

  const { min, max } = item.constraints;

  if ((min !== undefined && number < min) || (max !== undefined && number > max)) {
    return fail("out_of_range");
  }

  return { ok: true, value: number };
}

export function parseDraft(item: SettingItem, draft: string): DraftResult {
  switch (item.type) {
    case "boolean":
      return draft === "true" || draft === "false"
        ? { ok: true, value: draft === "true" }
        : fail("invalid_type");
    case "emailList":
      return parseEmailList(item, draft);
    case "integer":
      return parseInteger(item, draft);
    default:
      return parseText(item, draft);
  }
}

export type ChangePlan =
  | { kind: "none" }
  | { kind: "reset" }
  | { kind: "set"; value: unknown }
  | { kind: "invalid"; rule: string };

function sameValue(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function planChange(item: SettingItem, draft: string): ChangePlan {
  if (item.type === "boolean" && draft === INHERIT_DRAFT) {
    return item.source === "db" ? { kind: "reset" } : { kind: "none" };
  }

  const parsed = parseDraft(item, draft);

  if (!parsed.ok) {
    return { kind: "invalid", rule: parsed.rule };
  }

  return item.source === "db" && sameValue(item.dbValue, parsed.value)
    ? { kind: "none" }
    : { kind: "set", value: parsed.value };
}

export function buildChange(
  item: SettingItem,
  plan: Extract<ChangePlan, { kind: "reset" | "set" }>
): SettingChange {
  return plan.kind === "reset"
    ? { key: item.key, expectedVersion: item.version, reset: true }
    : { key: item.key, expectedVersion: item.version, value: plan.value };
}

export function raisesMinVersion(item: SettingItem, plan: ChangePlan) {
  if (item.key !== MIN_VERSION_KEY) {
    return false;
  }

  const next =
    plan.kind === "set"
      ? plan.value
      : plan.kind === "reset"
        ? fallbackValue(item)
        : null;

  return typeof next === "number" && next > Number(item.value ?? 0);
}

export function isReasonValid(reason: string) {
  const length = reason.trim().length;

  return length >= REASON_MIN && length <= REASON_MAX;
}

export function mergeUpdatedItems(
  current: SettingItem[],
  updated: SettingItem[]
) {
  const byKey = new Map(updated.map((item) => [item.key, item]));

  return current.map((item) => byKey.get(item.key) ?? item);
}

export function ruleMessageKey(rule: string) {
  return KNOWN_RULES.has(rule) ? `rules.${rule}` : "rules.generic";
}

export type SettingErrorInfo =
  | { kind: "conflict" }
  | { kind: "tableMissing" }
  | { kind: "rule"; rule: string }
  | { kind: "code"; code: string }
  | { kind: "other" };

export function describeSettingError(error: unknown): SettingErrorInfo {
  if (!(error instanceof ApiError)) {
    return { kind: "other" };
  }

  const { code } = error;

  if (code === "SETTING_VERSION_CONFLICT") {
    return { kind: "conflict" };
  }

  if (code === "SETTINGS_TABLE_MISSING") {
    return { kind: "tableMissing" };
  }

  if (code === "SETTING_INVALID_VALUE") {
    const rule =
      typeof error.details === "object" &&
      error.details !== null &&
      "rule" in error.details &&
      typeof error.details.rule === "string"
        ? error.details.rule
        : "";

    return { kind: "rule", rule };
  }

  if (code && KNOWN_ERROR_CODES.has(code)) {
    return { kind: "code", code };
  }

  return { kind: "other" };
}

export function ruleParams(item: SettingItem) {
  const { maxItems, min, max, maxLength } = item.constraints;

  return {
    maxItems: maxItems ?? 0,
    min: min ?? 0,
    max: max ?? 0,
    maxLength: maxLength ?? 0,
  };
}
