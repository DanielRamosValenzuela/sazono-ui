import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import en from "../../../../messages/en.json";
import es from "../../../../messages/es.json";
import type { RestaurantSummary } from "@/shared/types/analytics";
import { renderWithIntl } from "@/test/render-intl";
import { RestaurantCard } from "./restaurants-directory";

vi.mock("@/i18n/navigation", () => ({ Link: "a" }));

const restaurant: RestaurantSummary = {
  restaurantId: "9d1f6c0e-0000-4000-8000-000000000001",
  name: "Casa Sur",
  legalName: "Casa Sur SpA",
  slug: "casa-sur-providencia",
  branchQuota: 3,
  status: "ACTIVE",
  country: "CL",
  currency: "CLP",
  timezone: "America/Santiago",
  defaultLanguage: "es",
  createdAt: "2026-01-10T12:00:00.000Z",
  branchCount: 2,
  staffCount: 9,
};

describe("restaurants directory", () => {
  it("shows the slug on the card so the agent can match it with what the customer says", () => {
    const html = renderWithIntl(
      createElement(RestaurantCard, { restaurant, locale: "es" }),
    );

    expect(html).toContain("Casa Sur SpA");
    expect(html).toContain("casa-sur-providencia");
  });

  it("tells the agent what the search box understands, in both languages", () => {
    for (const [messages, words] of [
      [es, ["RUT", "correo", "teléfono", "sucursal"]],
      [en, ["tax ID", "email", "phone", "branch"]],
    ] as const) {
      const text = [
        messages.RestaurantsDirectory.searchLabel,
        messages.RestaurantsDirectory.searchPlaceholder,
      ].join(" ");

      for (const word of words) {
        expect(text.toLowerCase()).toContain(word.toLowerCase());
      }
    }
  });

  it("explains how to search by email and RUT", () => {
    expect(es.RestaurantsDirectory.searchHint).toContain("completa");
    expect(en.RestaurantsDirectory.searchHint.toLowerCase()).toContain("full");
  });

  it("includes the phone in the leads search", () => {
    expect(es.AdminLeads.searchPlaceholder.toLowerCase()).toContain("teléfono");
    expect(en.AdminLeads.searchPlaceholder.toLowerCase()).toContain("phone");
  });
});
