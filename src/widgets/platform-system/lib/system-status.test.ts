import { describe, expect, it } from "vitest";
import type { SystemCheck } from "@/shared/types/platform-settings";
import {
  groupChecks,
  normalizeLevel,
  summarizeChecks,
  visibleDetails,
} from "./system-status";

const checks: SystemCheck[] = [
  { id: "printing.pairingSecret", group: "printing", level: "off" },
  { id: "mail.apiKey", group: "mail", level: "ok" },
  { id: "security.production", group: "security", level: "warning" },
  { id: "mail.outbox", group: "mail", level: "warning", detail: { pending: 3, failed: 1 } },
  { id: "future.thing", group: "future", level: "mystery" as SystemCheck["level"] },
  { id: "push.firebase", group: "push", level: "off" },
  { id: "payments.transbank", group: "payments", level: "ok" },
];

describe("groupChecks", () => {
  it("orders the known groups and keeps check order inside each", () => {
    const groups = groupChecks(checks);

    expect(groups.map((entry) => entry.group)).toEqual([
      "mail",
      "security",
      "payments",
      "push",
      "printing",
      "future",
    ]);
    expect(groups[0].checks.map((check) => check.id)).toEqual(["mail.apiKey", "mail.outbox"]);
  });
});

describe("summarizeChecks", () => {
  it("counts each level and treats unknown levels as not configured", () => {
    expect(summarizeChecks(checks)).toEqual({ total: 7, ok: 2, warning: 2, off: 3 });
  });

  it("handles an empty list", () => {
    expect(summarizeChecks([])).toEqual({ total: 0, ok: 0, warning: 0, off: 0 });
  });
});

describe("normalizeLevel", () => {
  it("keeps ok and warning and maps everything else to off", () => {
    expect(normalizeLevel("ok")).toBe("ok");
    expect(normalizeLevel("warning")).toBe("warning");
    expect(normalizeLevel("off")).toBe("off");
    expect(normalizeLevel("???")).toBe("off");
  });
});

describe("visibleDetails", () => {
  it("shows only the whitelisted keys that carry a value", () => {
    expect(
      visibleDetails({
        id: "mail.outbox",
        group: "mail",
        level: "warning",
        detail: { pending: 0, failed: 2, source: null, secret: "hunter2", token: "abc" },
      })
    ).toEqual([
      { key: "pending", value: 0 },
      { key: "failed", value: 2 },
    ]);
  });

  it("returns nothing without details", () => {
    expect(visibleDetails({ id: "mail.apiKey", group: "mail", level: "ok" })).toEqual([]);
  });

  it("exposes the recipients source and count", () => {
    expect(
      visibleDetails({
        id: "mail.leadRecipients",
        group: "mail",
        level: "ok",
        detail: { source: "db", count: 2 },
      })
    ).toEqual([
      { key: "count", value: 2 },
      { key: "source", value: "db" },
    ]);
  });
});
