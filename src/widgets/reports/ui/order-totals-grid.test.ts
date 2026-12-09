import { createElement } from "react";
import { describe, expect, it } from "vitest";
import en from "../../../../messages/en.json";
import es from "../../../../messages/es.json";
import type { OrderDetailResponse } from "@/shared/types/reports";
import { renderWithIntl } from "@/test/render-intl";
import { OrderTotalsGrid } from "./order-totals-grid";

const totals: OrderDetailResponse["totals"] = {
  itemsCount: 3,
  itemsTotal: "10000",
  discount: "0",
  consumption: "10000",
  excludedItemsTotal: "0",
  subtotal: "10000",
  tax: "1597",
  billTotal: "10000",
  remaining: "0",
  paid: "10000",
  tip: "1000",
  collected: "11000",
  difference: "0",
  paidPaymentsCount: 1,
  refunded: "0",
  refundedTip: "0",
  refundedTotal: "0",
  net: "10000",
  reconciled: true,
};

function render(patch: Partial<OrderDetailResponse["totals"]> = {}) {
  return renderWithIntl(createElement(OrderTotalsGrid, { totals: { ...totals, ...patch } }));
}

describe("order totals grid", () => {
  it("shows the stored subtotal and the tax included in the bill", () => {
    const html = render();

    expect(html).toContain("Subtotal (antes de descuentos)");
    expect(html).toContain("IVA incluido");
    expect(html).toContain("1.597");
  });

  it("keeps the reconciliation rows it already had", () => {
    const html = render();

    for (const label of ["Total de líneas", "Total de la cuenta", "Pagado (consumo)", "Pendiente"]) {
      expect(html).toContain(label);
    }
  });

  it("shows the discount only when there is one", () => {
    expect(render()).not.toContain("Descuento");
    expect(render({ discount: "2500" })).toContain("Descuento");
  });

  it("does not print the new rows when an older backend does not send them", () => {
    const legacy = Object.fromEntries(
      Object.entries(totals).filter(([key]) => key !== "subtotal" && key !== "tax"),
    );
    const html = renderWithIntl(
      createElement(OrderTotalsGrid, { totals: legacy as OrderDetailResponse["totals"] }),
    );

    expect(html).not.toContain("IVA incluido");
    expect(html).not.toContain("Subtotal");
    expect(html).not.toContain("NaN");
  });

  it("has the labels in both languages", () => {
    expect(en.Reports.orderDetail.subtotal).toBeTruthy();
    expect(en.Reports.orderDetail.tax).toBeTruthy();
    expect(es.Reports.orderDetail.subtotal).toBeTruthy();
    expect(es.Reports.orderDetail.tax).toBeTruthy();
  });
});
