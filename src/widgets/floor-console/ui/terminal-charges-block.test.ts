import { QueryClient } from "@tanstack/react-query";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import es from "../../../../messages/es.json";
import type { TerminalCharge } from "@/shared/types/card-terminals";
import { renderWithIntl } from "@/test/render-intl";
import {
  TerminalChargesBlock,
  TerminalChargesList,
} from "./terminal-charges-block";

const base: TerminalCharge = {
  id: "7a9d3b0c-2f4e-4d8e-9a55-0d5c1e7f3a01",
  billId: "5a0b2f6e-1d5c-4a8f-93a1-0c6f6d8d7e21",
  terminalId: "b1c2d3e4-0000-4000-8000-000000000001",
  terminalName: "Caja 1",
  status: "APPROVED",
  active: false,
  amount: "10000",
  tipAmount: "1000",
  totalAmount: "11000",
  currency: "CLP",
  providerReference: "op-123",
  authorizationCode: "A1B2C3",
  cardBrand: "VISA",
  cardLast4: "4242",
  paymentMethod: "CREDIT_CARD",
  failureReason: null,
  manualResolution: false,
  resolutionNote: null,
  paymentId: "0e8a7c66-4a5b-4a4e-8d0b-3a5f9b3c9d10",
  sentAt: "2026-12-09T15:00:00.000Z",
  expiresAt: null,
  completedAt: "2026-12-09T15:01:00.000Z",
  createdAt: "2026-12-09T15:00:00.000Z",
};

function render(charges: TerminalCharge[]) {
  return renderWithIntl(createElement(TerminalChargesList, { charges }));
}

const branchId = "c0a80101-0000-4000-8000-000000000001";
const billId = base.billId;
const queryKey = ["terminal-charges", "bill", branchId, billId];

function renderBlock(prepare?: (client: QueryClient) => void) {
  const client = new QueryClient();
  prepare?.(client);

  return renderWithIntl(
    createElement(TerminalChargesBlock, { token: "t", branchId, billId }),
    client,
  );
}

describe("terminal charges block states", () => {
  it("shows a labelled skeleton while the charges are loading, never the empty message", () => {
    const html = renderBlock();

    expect(html).toContain('data-slot="skeleton"');
    expect(html).toContain("Cargando cobros con terminal");
    expect(html).not.toContain("Sin cobros con terminal");
    expect(html).not.toContain("Reintentar");
  });

  it("shows an alert with a retry button when the request failed, never the empty message", () => {
    const html = renderBlock((client) => {
      client.setQueryDefaults(queryKey, { retryOnMount: false });
      client
        .getQueryCache()
        .build(client, { queryKey })
        .setState({
          status: "error",
          error: new Error("boom"),
          errorUpdateCount: 1,
          errorUpdatedAt: Date.now(),
          fetchStatus: "idle",
        });
    });

    expect(html).toContain('role="alert"');
    expect(html).toContain("No pudimos cargar los cobros con terminal");
    expect(html).toContain("Reintentar");
    expect(html).not.toContain("Sin cobros con terminal");
    expect(html).not.toContain('data-slot="skeleton"');
  });

  it("shows the empty message only after the list loaded empty", () => {
    const html = renderBlock((client) => {
      client.setQueryData(queryKey, []);
    });

    expect(html).toContain("Sin cobros con terminal en esta cuenta");
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain('data-slot="skeleton"');
  });

  it("lists the charges once loaded", () => {
    const html = renderBlock((client) => {
      client.setQueryData(queryKey, [base]);
    });

    expect(html).toContain("Caja 1");
    expect(html).not.toContain("Sin cobros con terminal");
  });
});

describe("terminal charges list", () => {
  it("shows terminal, status, total, card and authorization for a charge linked to a payment", () => {
    const html = render([base]);

    expect(html).toContain("Cobros con terminal");
    expect(html).toContain("Caja 1");
    expect(html).toContain("Aprobado");
    expect(html).toContain("11.000");
    expect(html).toContain("VISA");
    expect(html).toContain("4242");
    expect(html).toContain("A1B2C3");
    expect(html).toContain("Registrado como pago en la cuenta");
    expect(html).not.toContain("Sin pago registrado");
  });

  it("warns when the terminal approved but no payment is linked to the bill", () => {
    const html = render([{ ...base, paymentId: null }]);

    expect(html).toContain("Aprobado");
    expect(html).toContain("Sin pago registrado en la cuenta");
  });

  it("shows manual resolution notes and failure reasons", () => {
    const html = render([
      { ...base, status: "UNKNOWN", paymentId: null, manualResolution: true, resolutionNote: "Voucher 991" },
      { ...base, id: "second", status: "DECLINED", paymentId: null, failureReason: "Fondos insuficientes" },
    ]);

    expect(html).toContain("Sin confirmar");
    expect(html).toContain("Resuelto a mano");
    expect(html).toContain("Voucher 991");
    expect(html).toContain("Rechazado");
    expect(html).toContain("Fondos insuficientes");
    expect(html).not.toContain("Sin pago registrado");
  });

  it("says so when the bill has no terminal charges", () => {
    const html = render([]);

    expect(html).toContain("Sin cobros con terminal en esta cuenta");
    expect(html).not.toContain("Sin pago registrado");
  });

  it("has a label for every charge status in both languages", async () => {
    const en = (await import("../../../../messages/en.json")).default;
    const statuses = ["PENDING", "SENT", "APPROVED", "DECLINED", "CANCELLED", "EXPIRED", "UNKNOWN"];

    for (const messages of [es, en]) {
      const floor = messages.FloorConsole as Record<string, string>;

      for (const status of statuses) {
        expect(floor[`terminalChargeStatus_${status}`]).toBeTruthy();
      }
    }
  });
});
