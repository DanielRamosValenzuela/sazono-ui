import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/http-client";
import type { SettingItem } from "@/shared/types/platform-settings";
import {
  INHERIT_DRAFT,
  buildChange,
  describeSettingError,
  draftFromItem,
  fallbackValue,
  formatSettingValue,
  groupSettings,
  isReasonValid,
  localizedText,
  mergeUpdatedItems,
  parseDraft,
  planChange,
  raisesMinVersion,
  ruleMessageKey,
  ruleParams,
} from "./setting-form";

function makeItem(overrides: Partial<SettingItem> = {}): SettingItem {
  return {
    key: "mail.replyTo",
    group: "mail",
    type: "email",
    labelEs: "Responder a",
    labelEn: "Reply-to address",
    descriptionEs: "Descripción",
    descriptionEn: "Description",
    value: null,
    source: "default",
    dbValue: null,
    envValue: null,
    defaultValue: null,
    version: 0,
    updatedAt: null,
    updatedBy: null,
    public: false,
    sensitivity: "normal",
    requiresReason: false,
    constraints: {},
    invalidInDb: false,
    ...overrides,
  };
}

const labels = { empty: "none", on: "on", off: "off" };

describe("groupSettings", () => {
  it("orders known groups first and keeps unknown groups last", () => {
    const groups = groupSettings([
      makeItem({ key: "x.a", group: "later" }),
      makeItem({ key: "realtime.a", group: "realtime" }),
      makeItem({ key: "mail.a", group: "mail" }),
      makeItem({ key: "mail.b", group: "mail" }),
      makeItem({ key: "staffApp.a", group: "staffApp" }),
    ]);

    expect(groups.map((entry) => entry.group)).toEqual([
      "mail",
      "staffApp",
      "realtime",
      "later",
    ]);
    expect(groups[0].items.map((item) => item.key)).toEqual(["mail.a", "mail.b"]);
  });
});

describe("localizedText", () => {
  const item = makeItem();

  it("uses the active locale", () => {
    expect(localizedText(item, "label", "es")).toBe("Responder a");
    expect(localizedText(item, "label", "en")).toBe("Reply-to address");
    expect(localizedText(item, "description", "en")).toBe("Description");
  });

  it("falls back to the key when the label is missing", () => {
    expect(localizedText(makeItem({ labelEs: "" }), "label", "es")).toBe("mail.replyTo");
  });
});

describe("fallbackValue", () => {
  it("prefers the environment over the default", () => {
    expect(fallbackValue(makeItem({ envValue: "a@b.cl", defaultValue: "x@y.cl" }))).toBe("a@b.cl");
    expect(fallbackValue(makeItem({ envValue: null, defaultValue: 5 }))).toBe(5);
  });

  it("keeps falsy but defined environment values", () => {
    expect(fallbackValue(makeItem({ envValue: false, defaultValue: true }))).toBe(false);
    expect(fallbackValue(makeItem({ envValue: 0, defaultValue: 9 }))).toBe(0);
  });
});

describe("formatSettingValue", () => {
  it("formats every value kind", () => {
    expect(formatSettingValue(null, labels)).toBe("none");
    expect(formatSettingValue("", labels)).toBe("none");
    expect(formatSettingValue([], labels)).toBe("none");
    expect(formatSettingValue(true, labels)).toBe("on");
    expect(formatSettingValue(false, labels)).toBe("off");
    expect(formatSettingValue(["a@b.cl", "c@d.cl"], labels)).toBe("a@b.cl, c@d.cl");
    expect(formatSettingValue(0, labels)).toBe("0");
    expect(formatSettingValue({ a: 1 }, labels)).toBe('{"a":1}');
  });
});

describe("parseDraft", () => {
  it("validates emails", () => {
    const item = makeItem({ type: "email" });

    expect(parseDraft(item, "  ana@example.com ")).toEqual({ ok: true, value: "ana@example.com" });
    expect(parseDraft(item, "nope")).toEqual({ ok: false, rule: "invalid_email" });
    expect(parseDraft(item, "   ")).toEqual({ ok: false, rule: "blank" });
  });

  it("validates text length and line breaks", () => {
    const item = makeItem({ type: "text", constraints: { maxLength: 5 } });

    expect(parseDraft(item, "1.4.2")).toEqual({ ok: true, value: "1.4.2" });
    expect(parseDraft(item, "1.4.22")).toEqual({ ok: false, rule: "too_long" });
    expect(parseDraft(item, "a\nb")).toEqual({ ok: false, rule: "header_injection" });
  });

  it("enforces https on urls", () => {
    const item = makeItem({ type: "url", constraints: { httpsOnly: true } });

    expect(parseDraft(item, "https://example.com/app")).toEqual({
      ok: true,
      value: "https://example.com/app",
    });
    expect(parseDraft(item, "http://example.com")).toEqual({ ok: false, rule: "https_required" });
    expect(parseDraft(item, "not a url")).toEqual({ ok: false, rule: "invalid_url" });
  });

  it("parses email lists, deduplicating and enforcing the maximum", () => {
    const item = makeItem({ type: "emailList", constraints: { maxItems: 2 } });

    expect(parseDraft(item, "A@b.cl, a@b.cl\nc@d.cl")).toEqual({
      ok: true,
      value: ["a@b.cl", "c@d.cl"],
    });
    expect(parseDraft(item, "")).toEqual({ ok: true, value: [] });
    expect(parseDraft(item, "a@b.cl c@d.cl e@f.cl")).toEqual({ ok: false, rule: "max_items" });
    expect(parseDraft(item, "a@b.cl, nope")).toEqual({ ok: false, rule: "invalid_email" });
  });

  it("parses integers within their range", () => {
    const item = makeItem({ type: "integer", constraints: { min: 0, max: 100 } });

    expect(parseDraft(item, " 42 ")).toEqual({ ok: true, value: 42 });
    expect(parseDraft(item, "101")).toEqual({ ok: false, rule: "out_of_range" });
    expect(parseDraft(item, "-1")).toEqual({ ok: false, rule: "out_of_range" });
    expect(parseDraft(item, "1.5")).toEqual({ ok: false, rule: "not_integer" });
    expect(parseDraft(item, "abc")).toEqual({ ok: false, rule: "invalid_type" });
    expect(parseDraft(item, "0x10")).toEqual({ ok: false, rule: "invalid_type" });
    expect(parseDraft(item, "")).toEqual({ ok: false, rule: "blank" });
  });

  it("parses explicit booleans only", () => {
    const item = makeItem({ type: "boolean" });

    expect(parseDraft(item, "true")).toEqual({ ok: true, value: true });
    expect(parseDraft(item, "false")).toEqual({ ok: true, value: false });
    expect(parseDraft(item, INHERIT_DRAFT)).toEqual({ ok: false, rule: "invalid_type" });
  });
});

describe("draftFromItem", () => {
  it("starts booleans on the stored choice or on inherit", () => {
    expect(draftFromItem(makeItem({ type: "boolean", source: "db", value: false }))).toBe("false");
    expect(draftFromItem(makeItem({ type: "boolean", source: "env", value: true }))).toBe(INHERIT_DRAFT);
  });

  it("joins lists by line and renders empty values as blank", () => {
    expect(draftFromItem(makeItem({ type: "emailList", value: ["a@b.cl", "c@d.cl"] }))).toBe(
      "a@b.cl\nc@d.cl"
    );
    expect(draftFromItem(makeItem({ value: null }))).toBe("");
    expect(draftFromItem(makeItem({ type: "integer", value: 7 }))).toBe("7");
  });
});

describe("planChange and buildChange", () => {
  it("plans a set with the current version as expectedVersion", () => {
    const item = makeItem({ version: 3, source: "db", dbValue: "a@b.cl", value: "a@b.cl" });
    const plan = planChange(item, "c@d.cl");

    expect(plan).toEqual({ kind: "set", value: "c@d.cl" });
    expect(buildChange(item, plan as { kind: "set"; value: unknown })).toEqual({
      key: "mail.replyTo",
      expectedVersion: 3,
      value: "c@d.cl",
    });
  });

  it("does nothing when the value did not change", () => {
    const item = makeItem({ source: "db", dbValue: "a@b.cl", value: "a@b.cl" });

    expect(planChange(item, "a@b.cl")).toEqual({ kind: "none" });
  });

  it("saves an unchanged value when it only came from the environment", () => {
    const item = makeItem({ source: "env", envValue: "a@b.cl", value: "a@b.cl" });

    expect(planChange(item, "a@b.cl")).toEqual({ kind: "set", value: "a@b.cl" });
  });

  it("reports invalid drafts", () => {
    expect(planChange(makeItem(), "nope")).toEqual({ kind: "invalid", rule: "invalid_email" });
  });

  it("turns the inherit choice into a reset only when a value is stored", () => {
    const stored = makeItem({ type: "boolean", source: "db", dbValue: true, value: true, version: 2 });
    const plan = planChange(stored, INHERIT_DRAFT);

    expect(plan).toEqual({ kind: "reset" });
    expect(buildChange(stored, plan as { kind: "reset" })).toEqual({
      key: "mail.replyTo",
      expectedVersion: 2,
      reset: true,
    });
    expect(planChange(makeItem({ type: "boolean", source: "env" }), INHERIT_DRAFT)).toEqual({
      kind: "none",
    });
  });
});

describe("raisesMinVersion", () => {
  const minVersion = makeItem({
    key: "staffApp.minVersionCode",
    type: "integer",
    value: 10,
    source: "db",
    dbValue: 10,
    envValue: 50,
    defaultValue: 0,
  });

  it("flags increases only", () => {
    expect(raisesMinVersion(minVersion, { kind: "set", value: 11 })).toBe(true);
    expect(raisesMinVersion(minVersion, { kind: "set", value: 10 })).toBe(false);
    expect(raisesMinVersion(minVersion, { kind: "set", value: 3 })).toBe(false);
  });

  it("flags a reset that falls back to a higher value", () => {
    expect(raisesMinVersion(minVersion, { kind: "reset" })).toBe(true);
    expect(raisesMinVersion({ ...minVersion, envValue: null }, { kind: "reset" })).toBe(false);
  });

  it("ignores other settings and invalid plans", () => {
    expect(raisesMinVersion(makeItem({ type: "integer", value: 1 }), { kind: "set", value: 99 })).toBe(false);
    expect(raisesMinVersion(minVersion, { kind: "invalid", rule: "blank" })).toBe(false);
  });
});

describe("isReasonValid", () => {
  it("requires between 10 and 500 trimmed characters", () => {
    expect(isReasonValid("short")).toBe(false);
    expect(isReasonValid("   123456789   ")).toBe(false);
    expect(isReasonValid("1234567890")).toBe(true);
    expect(isReasonValid("x".repeat(500))).toBe(true);
    expect(isReasonValid("x".repeat(501))).toBe(false);
  });
});

describe("mergeUpdatedItems", () => {
  it("replaces only the refreshed items and keeps the order", () => {
    const first = makeItem({ key: "a", version: 1 });
    const second = makeItem({ key: "b", version: 1 });
    const merged = mergeUpdatedItems([first, second], [{ ...second, version: 2 }]);

    expect(merged.map((item) => [item.key, item.version])).toEqual([
      ["a", 1],
      ["b", 2],
    ]);
  });
});

describe("rule helpers", () => {
  it("maps known rules and falls back to a generic message", () => {
    expect(ruleMessageKey("https_required")).toBe("rules.https_required");
    expect(ruleMessageKey("something_new")).toBe("rules.generic");
    expect(ruleMessageKey("")).toBe("rules.generic");
  });

  it("always provides every constraint parameter", () => {
    expect(ruleParams(makeItem({ constraints: { maxItems: 5 } }))).toEqual({
      maxItems: 5,
      min: 0,
      max: 0,
      maxLength: 0,
    });
  });
});

describe("describeSettingError", () => {
  const apiError = (status: number, body: Record<string, unknown>) =>
    new ApiError("boom", status, body);

  it("detects a version conflict", () => {
    expect(
      describeSettingError(
        apiError(409, { code: "SETTING_VERSION_CONFLICT", key: "mail.from", currentVersion: 4 })
      )
    ).toEqual({ kind: "conflict" });
  });

  it("detects the missing table", () => {
    expect(describeSettingError(apiError(503, { code: "SETTINGS_TABLE_MISSING" }))).toEqual({
      kind: "tableMissing",
    });
  });

  it("reads the validation rule", () => {
    expect(
      describeSettingError(
        apiError(400, { code: "SETTING_INVALID_VALUE", key: "staffApp.downloadUrl", rule: "https_required" })
      )
    ).toEqual({ kind: "rule", rule: "https_required" });
    expect(describeSettingError(apiError(400, { code: "SETTING_INVALID_VALUE" }))).toEqual({
      kind: "rule",
      rule: "",
    });
  });

  it("passes through the known codes and ignores the rest", () => {
    expect(describeSettingError(apiError(400, { code: "SETTING_REASON_REQUIRED" }))).toEqual({
      kind: "code",
      code: "SETTING_REASON_REQUIRED",
    });
    expect(describeSettingError(apiError(403, { code: "PLATFORM_ADMIN_INACTIVE" }))).toEqual({
      kind: "code",
      code: "PLATFORM_ADMIN_INACTIVE",
    });
    expect(describeSettingError(apiError(500, { code: "WHATEVER" }))).toEqual({ kind: "other" });
    expect(describeSettingError(new Error("x"))).toEqual({ kind: "other" });
  });
});
