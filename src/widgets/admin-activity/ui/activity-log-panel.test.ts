import { createElement } from "react";
import { describe, expect, it } from "vitest";
import en from "../../../../messages/en.json";
import es from "../../../../messages/es.json";
import type { AuditLogEntry } from "@/shared/types/audit-logs";
import { renderWithIntl } from "@/test/render-intl";
import { ActivityRow } from "./activity-log-panel";

const supportEntry: AuditLogEntry = {
  auditLogId: "6f1c0a52-3a8a-4a77-8d7e-5b8d6a1c9e10",
  createdAt: "2026-12-09T15:00:00.000Z",
  action: "SUPPORT_SESSION_STARTED",
  entityType: "SupportSession",
  entityId: "0b6d5c3e-7a31-4c06-9b9f-1e2a3b4c5d6e",
  actorStaffUserId: null,
  actorName: "Camila",
  actorRole: null,
  actorKind: "PLATFORM",
  bill: null,
  reason: "Revisar la caja del turno noche",
  before: null,
  after: null,
};

function render(entry: AuditLogEntry, actionLabel = "Soporte abrió una vista") {
  return renderWithIntl(
    createElement("ul", null, createElement(ActivityRow, { entry, actionLabel })),
  );
}

describe("activity row for platform actors", () => {
  it("shows the support operator first name together with the Sazono team", () => {
    const html = render(supportEntry);

    expect(html).toContain("Camila (Equipo Sazono)");
    expect(html).toContain("Revisar la caja del turno noche");
  });

  it("falls back to the Sazono team when the platform row has no name", () => {
    const html = render({ ...supportEntry, actorName: null, action: "RESTAURANT_UPDATED" });

    expect(html).toContain("Equipo Sazono");
    expect(html).not.toContain("Camila");
  });

  it("still shows the staff name for staff rows", () => {
    const html = render({
      ...supportEntry,
      actorKind: "STAFF",
      actorName: "Pedro Soto",
      action: "TABLE_SESSION_MOVED",
    });

    expect(html).toContain("Pedro Soto");
    expect(html).not.toContain("Equipo Sazono");
  });
});

describe("emergency access reset rows", () => {
  const resetEntry: AuditLogEntry = {
    ...supportEntry,
    action: "PLATFORM_STAFF_PASSWORD_RESET",
    entityType: "StaffUser",
    after: { method: "TEMPORARY_PASSWORD" },
    reason: "La administradora perdió su correo; verificada por videollamada",
  };

  it("shows the operator first name next to the Sazono team and the reason", () => {
    const html = render(resetEntry, es.AdminActivity.actions.PLATFORM_STAFF_PASSWORD_RESET);

    expect(html).toContain("Sazono restableció el acceso de una persona del equipo");
    expect(html).toContain("Camila (Equipo Sazono)");
    expect(html).toContain("La administradora perdió su correo; verificada por videollamada");
  });

  it.each([
    ["es", es],
    ["en", en],
  ])("has a label in %s", (_locale, messages) => {
    const actions = messages.AdminActivity.actions as Record<string, string>;

    expect(actions.PLATFORM_STAFF_PASSWORD_RESET).toBeTruthy();
    expect(actions.PLATFORM_STAFF_PASSWORD_RESET).not.toBe("PLATFORM_STAFF_PASSWORD_RESET");
  });
});

describe("support session action labels", () => {
  it.each([
    ["es", es],
    ["en", en],
  ])("has both labels in %s", (_locale, messages) => {
    const actions = messages.AdminActivity.actions as Record<string, string>;

    expect(actions.SUPPORT_SESSION_STARTED).toBeTruthy();
    expect(actions.SUPPORT_SESSION_ENDED).toBeTruthy();
  });
});
