import { createTranslator } from "next-intl";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import es from "../../../../messages/es.json";
import type { Lead } from "@/shared/types/leads";
import { LeadCard, LeadRow } from "./leads-list";

const lead: Lead = {
  leadId: "7d4b8c1e-1b6a-4f0e-9a39-0f2c7e6b9a10",
  name: "Ana",
  email: "ana@resto.cl",
  phone: null,
  businessName: "Resto Ana",
  intent: "DEMO_REQUEST",
  message: null,
  status: "NEW",
  createdAt: "2026-12-09T12:00:00.000Z",
};

const t = createTranslator({
  locale: "es",
  messages: es,
  namespace: "AdminLeads",
}) as unknown as ComponentProps<typeof LeadRow>["t"];

function props(canEdit: boolean) {
  return {
    lead,
    locale: "es",
    t,
    canEdit,
    isUpdating: false,
    onStatusChange: vi.fn(),
    onOpen: vi.fn(),
  };
}

function row(canEdit: boolean) {
  return renderToStaticMarkup(
    createElement(
      "table",
      null,
      createElement("tbody", null, createElement(LeadRow, props(canEdit))),
    ),
  );
}

function card(canEdit: boolean) {
  return renderToStaticMarkup(
    createElement("ul", null, createElement(LeadCard, props(canEdit))),
  );
}

describe("lead status editing", () => {
  it("gives an owner the status selector in the row and the card", () => {
    expect(row(true)).toContain("<select");
    expect(row(true)).toContain("Cambiar el estado de Ana");
    expect(card(true)).toContain("<select");
  });

  it("shows support only the status label, never a selector", () => {
    expect(row(false)).not.toContain("<select");
    expect(row(false)).toContain("Nuevo");
    expect(card(false)).not.toContain("<select");
    expect(card(false)).toContain("Nuevo");
  });
});
