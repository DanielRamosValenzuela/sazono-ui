import { createTranslator } from "next-intl";
import { type ComponentProps, createElement } from "react";
import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "../../../../messages/es.json";
import type { CurrentBill } from "@/shared/types/billing";
import type { TerminalCharge } from "@/shared/types/card-terminals";
import { renderWithIntl } from "@/test/render-intl";
import { enterViewAsTab, stubLocation } from "@/test/view-as-tab";

vi.mock("@/i18n/navigation", () => ({ Link: "a" }));

vi.mock("./lazy-dialogs", async (importOriginal) => {
  const original = await importOriginal<typeof import("./lazy-dialogs")>();
  const { TerminalChargesBlock } = await import("./terminal-charges-block");

  return { ...original, TerminalChargesBlock };
});

vi.mock("next/image", async () => {
  const { createElement } = await import("react");

  return {
    default: ({ src, alt }: { src: string; alt: string }) =>
      createElement("img", { src, alt }),
  };
});

const bill: CurrentBill = {
  billId: "5a0b2f6e-1d5c-4a8f-93a1-0c6f6d8d7e21",
  tableSessionId: "9a8b7c6d-0000-4000-8000-000000000002",
  branchId: "b0b0b0b0-0000-4000-8000-000000000003",
  status: "OPEN",
  subtotalAmount: "10000",
  taxAmount: "0",
  tipAmount: "0",
  totalAmount: "10000",
  remainingAmount: "10000",
  openedAt: "2026-12-09T15:00:00.000Z",
  closedAt: null,
  closeReason: null,
};

const charge = {
  id: "7a9d3b0c-2f4e-4d8e-9a55-0d5c1e7f3a01",
  billId: bill.billId,
  terminalName: "Caja 1",
  status: "APPROVED",
  amount: "10000",
  tipAmount: "0",
  totalAmount: "10000",
  currency: "CLP",
  paymentId: null,
  createdAt: "2026-12-09T15:00:00.000Z",
} as unknown as TerminalCharge;

async function render() {
  const { BillSummary } = await import("./floor-console");
  const t = createTranslator({
    locale: "es",
    messages: es,
    namespace: "FloorConsole",
  }) as unknown as ComponentProps<typeof BillSummary>["t"];
  const client = new QueryClient();
  client.setQueryData(
    ["terminal-charges", "bill", bill.branchId, bill.billId],
    [charge],
  );

  return renderWithIntl(
    createElement(BillSummary, {
      bill,
      billError: null,
      canPay: true,
      canPrint: false,
      token: "t",
      branchId: bill.branchId,
      isLoadingBill: false,
      locale: "es",
      onPayClick: vi.fn(),
      t,
    }),
    client,
  );
}

describe("bill summary charge action", () => {
  beforeEach(() => {
    stubLocation("");
    vi.resetModules();
  });

  it("enables Cobrar in a normal tab and shows no terminal charges block", async () => {
    const html = await render();

    expect(html).not.toContain("Cobros con terminal");
    expect(html).toMatch(
      /<button(?![^>]*\sdisabled="")[^>]*>(?:<svg[^>]*>.*?<\/svg>)?Cobrar<\/button>/,
    );
  });

  it("disables Cobrar in a view-as tab and explains why", async () => {
    enterViewAsTab();
    const html = await render();

    expect(html).toMatch(
      /<button[^>]*\sdisabled=""[^>]*>(?:<svg[^>]*>.*?<\/svg>)?Cobrar<\/button>/,
    );
    expect(html).toContain("solo lectura");
    expect(html).toContain("Cobros con terminal");
    expect(html).toContain("Sin pago registrado en la cuenta");
  });
});
