import { QueryClient } from "@tanstack/react-query";
import { type ComponentProps, createElement } from "react";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/http-client";
import type {
  RestaurantActivity,
  RestaurantAttention,
  RestaurantFeeSummary,
} from "@/shared/types/analytics";
import { renderWithIntl } from "@/test/render-intl";
import { InsightCard } from "./insight-card";
import { RestaurantActivityCard, activityKey } from "./restaurant-activity-card";
import { RestaurantAttentionCard, attentionKey } from "./restaurant-attention-card";
import { RestaurantFeeCard, feeSummaryKey } from "./restaurant-fee-card";

const RESTAURANT_ID = "9d1f6c0e-0000-4000-8000-000000000001";

function newClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function failedClient(key: readonly unknown[]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, retryOnMount: false } },
  });
  client
    .getQueryCache()
    .build(client, { queryKey: key })
    .setState({
      status: "error",
      error: new ApiError("boom", 500),
      errorUpdateCount: 1,
      fetchStatus: "idle",
    });
  return client;
}

const attention: RestaurantAttention = {
  branches: [
    {
      branchId: "b1",
      name: "Centro",
      items: [
        { kind: "PRINTERS_OFFLINE", count: 2, samples: ["Cocina", "Barra"] },
        { kind: "PAYMENT_ACCOUNT_ERROR", count: 1, samples: ["Mercado Pago"] },
      ],
    },
    { branchId: "b2", name: "Costanera", items: [] },
  ],
  lastOrderAt: "2026-12-09T01:30:00.000Z",
  lastPaidAt: null,
};

describe("InsightCard", () => {
  const base: ComponentProps<typeof InsightCard> = {
    title: "Titulo de tarjeta",
    description: "Descripcion",
    isLoading: false,
    isError: false,
    errorMessage: "No se pudo cargar",
    onRetry: () => undefined,
    children: createElement("p", null, "contenido"),
  };

  it("shows a busy skeleton while loading and hides the content", () => {
    const props = { ...base, isLoading: true };
    const html = renderWithIntl(createElement(InsightCard, props));

    expect(html).toContain("Titulo de tarjeta");
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain("contenido");
  });

  it("shows an alert with a retry button on error", () => {
    const props = { ...base, isError: true };
    const html = renderWithIntl(createElement(InsightCard, props));

    expect(html).toContain('role="alert"');
    expect(html).toContain("No se pudo cargar");
    expect(html).toContain("<button");
    expect(html).toContain("Reintentar");
    expect(html).not.toContain("contenido");
  });

  it("is a labelled region and shows the content when ready", () => {
    const html = renderWithIntl(createElement(InsightCard, base));

    expect(html).toContain("<section");
    expect(html).toContain("aria-labelledby=");
    expect(html).toContain("contenido");
  });
});

describe("RestaurantAttentionCard", () => {
  it("shows the loading state without data", () => {
    const html = renderWithIntl(
      createElement(RestaurantAttentionCard, {
        accessToken: "tok",
        restaurantId: RESTAURANT_ID,
      }),
      newClient(),
    );

    expect(html).toContain("Estado operativo");
    expect(html).toContain('aria-busy="true"');
  });

  it("shows the error state with a retry button", () => {
    const html = renderWithIntl(
      createElement(RestaurantAttentionCard, {
        accessToken: "tok",
        restaurantId: RESTAURANT_ID,
      }),
      failedClient(attentionKey(RESTAURANT_ID)),
    );

    expect(html).toContain("No pudimos cargar el estado operativo");
    expect(html).toContain("Reintentar");
  });

  it("lists what needs attention per branch with plain-language labels and shows the payment error once", () => {
    const client = newClient();
    client.setQueryData(attentionKey(RESTAURANT_ID), attention);
    const html = renderWithIntl(
      createElement(RestaurantAttentionCard, {
        accessToken: "tok",
        restaurantId: RESTAURANT_ID,
      }),
      client,
    );

    expect(html).toContain("Centro");
    expect(html).toContain("2 impresoras sin conexión");
    expect(html).toContain("Cocina · Barra");
    expect(html).toContain("Todo el restaurante");
    expect(html.match(/cuenta de pago con problemas/g)).toHaveLength(1);
    expect(html).toContain("Costanera");
    expect(html).toContain("Todo en orden: sin alertas");
    expect(html).toContain("Último pedido");
    expect(html).toContain("8 dic 2026");
    expect(html).toContain("Sin registros");
    expect(html).not.toMatch(/PRINTERS_OFFLINE|PAYMENT_ACCOUNT_ERROR/);
  });

  it("says so when the restaurant has no active branches", () => {
    const client = newClient();
    client.setQueryData(attentionKey(RESTAURANT_ID), {
      branches: [],
      lastOrderAt: null,
      lastPaidAt: null,
    });
    const html = renderWithIntl(
      createElement(RestaurantAttentionCard, {
        accessToken: "tok",
        restaurantId: RESTAURANT_ID,
      }),
      client,
    );

    expect(html).toContain("no tiene sucursales activas");
  });
});

const activity: RestaurantActivity = {
  items: [
    {
      id: "a1",
      createdAt: "2026-12-08T15:00:00.000Z",
      operatorFirstName: "Camila",
      changes: [
        { field: "status", before: "ACTIVE", after: "INACTIVE" },
        { field: "branchQuota", before: 1, after: 3 },
        { field: "legalName", before: null, after: "Casa Sur SpA" },
        { field: "mysteryField", before: "x", after: "y" },
      ],
    },
    { id: "a2", createdAt: "2026-12-07T15:00:00.000Z", operatorFirstName: null, changes: [] },
  ],
};

describe("RestaurantActivityCard", () => {
  it("shows loading and error states", () => {
    const loading = renderWithIntl(
      createElement(RestaurantActivityCard, { accessToken: "tok", restaurantId: RESTAURANT_ID }),
      newClient(),
    );
    const failed = renderWithIntl(
      createElement(RestaurantActivityCard, { accessToken: "tok", restaurantId: RESTAURANT_ID }),
      failedClient(activityKey(RESTAURANT_ID)),
    );

    expect(loading).toContain("Cambios hechos por Sazono");
    expect(loading).toContain('aria-busy="true"');
    expect(failed).toContain("No pudimos cargar el historial de cambios");
  });

  it("shows an empty state", () => {
    const client = newClient();
    client.setQueryData(activityKey(RESTAURANT_ID), { items: [] });
    const html = renderWithIntl(
      createElement(RestaurantActivityCard, { accessToken: "tok", restaurantId: RESTAURANT_ID }),
      client,
    );

    expect(html).toContain("Todavía no hay cambios registrados");
  });

  it("shows who, when and what changed with localized field and status names", () => {
    const client = newClient();
    client.setQueryData(activityKey(RESTAURANT_ID), activity);
    const html = renderWithIntl(
      createElement(RestaurantActivityCard, { accessToken: "tok", restaurantId: RESTAURANT_ID }),
      client,
    );

    expect(html).toContain("Camila");
    expect(html).toContain("8 dic 2026");
    expect(html).toContain("Estado: Activo → Inactivo");
    expect(html).toContain("Cupo de sucursales: 1 → 3");
    expect(html).toContain("Razón social: (vacío) → Casa Sur SpA");
    expect(html).toContain("Equipo Sazono");
    expect(html).toContain("Sin detalle de los campos");
    expect(html).not.toContain("mysteryField");
    expect(html).not.toMatch(/ACTIVE|INACTIVE/);
  });
});

const fees: RestaurantFeeSummary = {
  items: [
    {
      period: "2026-11",
      netSales: "1011624.00",
      carryOver: "0.00",
      feeBps: 100,
      feeAmount: "10116.00",
      status: "ISSUED",
    },
    {
      period: "2026-10",
      netSales: "-5000.00",
      carryOver: "-20000.00",
      feeBps: 150,
      feeAmount: "0.00",
      status: "WAIVED",
    },
  ],
};

describe("RestaurantFeeCard", () => {
  it("shows loading and error states", () => {
    const loading = renderWithIntl(
      createElement(RestaurantFeeCard, {
        accessToken: "tok",
        restaurantId: RESTAURANT_ID,
        currency: "CLP",
      }),
      newClient(),
    );
    const failed = renderWithIntl(
      createElement(RestaurantFeeCard, {
        accessToken: "tok",
        restaurantId: RESTAURANT_ID,
        currency: "CLP",
      }),
      failedClient(feeSummaryKey(RESTAURANT_ID)),
    );

    expect(loading).toContain("Comisión de Sazono");
    expect(loading).toContain('aria-busy="true"');
    expect(failed).toContain("No pudimos cargar el resumen de comisión");
  });

  it("shows an empty state when no period was issued", () => {
    const client = newClient();
    client.setQueryData(feeSummaryKey(RESTAURANT_ID), { items: [] });
    const html = renderWithIntl(
      createElement(RestaurantFeeCard, {
        accessToken: "tok",
        restaurantId: RESTAURANT_ID,
        currency: "CLP",
      }),
      client,
    );

    expect(html).toContain("Todavía no se emite ningún período");
  });

  it("shows each issued period with amounts, rate and a plain status", () => {
    const client = newClient();
    client.setQueryData(feeSummaryKey(RESTAURANT_ID), fees);
    const html = renderWithIntl(
      createElement(RestaurantFeeCard, {
        accessToken: "tok",
        restaurantId: RESTAURANT_ID,
        currency: "CLP",
      }),
      client,
    );

    expect(html).toContain("noviembre de 2026");
    expect(html).toContain("octubre de 2026");
    expect(html).toContain("1.011.624");
    expect(html).toContain("10.116");
    expect(html).toContain("1%");
    expect(html).toContain("1,5%");
    expect(html).toContain("Emitido");
    expect(html).toContain("Condonado");
    expect(html).toContain("-$5.000");
    expect(html).toContain("-$20.000");
    expect(html).not.toMatch(/ISSUED|WAIVED/);
  });
});
