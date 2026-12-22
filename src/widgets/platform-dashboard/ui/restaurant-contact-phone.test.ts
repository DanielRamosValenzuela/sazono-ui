import { QueryClient } from "@tanstack/react-query";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import type {
  RestaurantActivity,
  RestaurantDetail as RestaurantDetailData,
} from "@/shared/types/analytics";
import { renderWithIntl } from "@/test/render-intl";
import { RegisterRestaurantForm } from "./register-restaurant-form";
import { RestaurantActivityCard, activityKey } from "./restaurant-activity-card";
import { RestaurantContactCard } from "./restaurant-contact-card";
import { RestaurantDetail } from "./restaurant-detail";

const session = vi.hoisted(() => ({ isPlatformSupport: false }));

vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
vi.mock("@/features/admin-session/model/use-admin-session", () => ({
  useAdminSession: () => ({
    isClientReady: true,
    accessToken: "tok",
    isPlatformSupport: session.isPlatformSupport,
  }),
}));
vi.mock("@/features/view-as/ui/view-as-button", () => ({
  ViewAsButton: () => null,
}));
vi.mock("./lazy-restaurant-cards", () => ({
  RestaurantActivityCard: () => null,
  RestaurantAttentionCard: () => null,
  RestaurantFeeCard: () => null,
}));

const RESTAURANT_ID = "9d1f6c0e-0000-4000-8000-000000000001";

const detail: RestaurantDetailData = {
  restaurantId: RESTAURANT_ID,
  name: "Casa Sur",
  legalName: "Casa Sur SpA",
  taxId: "12.345.678-5",
  contactPhone: "+56912345678",
  slug: "casa-sur",
  branchQuota: 3,
  status: "ACTIVE",
  country: "CL",
  currency: "CLP",
  timezone: "America/Santiago",
  defaultLanguage: "es",
  createdAt: "2026-01-10T12:00:00.000Z",
  branches: [],
  staff: [],
};

function renderDetail(data: RestaurantDetailData, isPlatformSupport: boolean) {
  session.isPlatformSupport = isPlatformSupport;
  vi.stubGlobal("location", { origin: "https://sazono.test" });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["admin", "restaurants", "detail", RESTAURANT_ID], data);

  return renderWithIntl(
    createElement(RestaurantDetail, { restaurantId: RESTAURANT_ID }),
    client,
  );
}

describe("RestaurantContactCard", () => {
  it("offers call and WhatsApp links when there is a phone", () => {
    const html = renderWithIntl(
      createElement(RestaurantContactCard, { phone: "+56912345678", canEdit: false }),
    );

    expect(html).toContain("Teléfono de contacto");
    expect(html).toContain("+56912345678");
    expect(html).toContain('href="tel:+56912345678"');
    expect(html).toContain('href="https://wa.me/56912345678"');
    expect(html).toContain("Llamar");
    expect(html).not.toContain("No registrado");
  });

  it("links a foreign number with its own country code", () => {
    const html = renderWithIntl(
      createElement(RestaurantContactCard, { phone: "+14155550132", canEdit: false }),
    );

    expect(html).toContain('href="tel:+14155550132"');
    expect(html).toContain('href="https://wa.me/14155550132"');
  });

  it("does not guess a WhatsApp chat for a number without country", () => {
    const html = renderWithIntl(
      createElement(RestaurantContactCard, { phone: "23456789", canEdit: false }),
    );

    expect(html).toContain('href="tel:23456789"');
    expect(html).not.toContain("wa.me");
  });

  it("says it is not registered and hints the owner how to add it", () => {
    const owner = renderWithIntl(
      createElement(RestaurantContactCard, { phone: null, canEdit: true }),
    );
    const support = renderWithIntl(
      createElement(RestaurantContactCard, { phone: null, canEdit: false }),
    );

    expect(owner).toContain("No registrado");
    expect(owner).toContain("Editar restaurante");
    expect(owner).not.toContain("tel:");
    expect(support).toContain("No registrado");
    expect(support).not.toContain("Editar restaurante");
  });

  it("treats a missing field from an older server as not registered", () => {
    const html = renderWithIntl(
      createElement(RestaurantContactCard, { phone: undefined, canEdit: true }),
    );

    expect(html).toContain("No registrado");
  });
});

describe("restaurant detail contact phone", () => {
  it("lets an owner edit the phone and shows the contact links", () => {
    const html = renderDetail(detail, false);

    expect(html).toContain('id="detail-contact-phone"');
    expect(html).toContain('type="tel"');
    expect(html).toContain("Si lo dejas vacío, se borra");
    expect(html).toContain('href="tel:+56912345678"');
    expect(html).not.toContain("<fieldset disabled");
  });

  it("shows support the phone and a read-only form", () => {
    const html = renderDetail(detail, true);

    expect(html).toContain('href="tel:+56912345678"');
    expect(html).toContain('href="https://wa.me/56912345678"');
    expect(html).toMatch(/<fieldset[^>]*disabled/);
    expect(html).not.toContain("Guardar cambios");
  });

  it("marks a restaurant without phone as not registered", () => {
    const html = renderDetail({ ...detail, contactPhone: null }, false);

    expect(html).toContain("No registrado");
    expect(html).toContain("Puedes agregarlo en");
    expect(html).not.toContain('href="tel:');
  });
});

describe("register restaurant form contact phone", () => {
  it("asks for an optional contact phone", () => {
    const html = renderWithIntl(
      createElement(RegisterRestaurantForm, { isPending: false, onSubmit: () => undefined }),
    );

    expect(html).toContain('id="restaurant-contact-phone"');
    expect(html).toContain('type="tel"');
    expect(html).toContain("Teléfono de contacto");
    expect(html).not.toMatch(/id="restaurant-contact-phone"[^>]*required/);
    expect(html).toContain("Solo lo ve el equipo de Sazono");
  });
});

describe("restaurant activity contact phone", () => {
  it("names the field and never prints the redacted value", () => {
    const activity: RestaurantActivity = {
      items: [
        {
          id: "a1",
          createdAt: "2026-12-08T15:00:00.000Z",
          operatorFirstName: "Camila",
          changes: [
            { field: "contactPhone", before: null, after: "[oculto]" },
            { field: "contactPhone", before: "[oculto]", after: null },
          ],
        },
      ],
    };
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(activityKey(RESTAURANT_ID), activity);
    const html = renderWithIntl(
      createElement(RestaurantActivityCard, { accessToken: "tok", restaurantId: RESTAURANT_ID }),
      client,
    );

    expect(html).toContain("Teléfono de contacto: (vacío) → (oculto)");
    expect(html).toContain("Teléfono de contacto: (oculto) → (vacío)");
    expect(html).not.toContain("[oculto]");
  });
});
