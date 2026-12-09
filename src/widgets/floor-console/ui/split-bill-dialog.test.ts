import { createElement } from "react";
import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BillSplit } from "@/shared/types/billing";
import { renderWithIntl } from "@/test/render-intl";
import { enterViewAsTab, stubLocation } from "@/test/view-as-tab";

vi.mock("@/components/ui/dialog", async () => {
  const { createElement, Fragment } = await import("react");
  const passthrough = ({ children }: { children?: unknown }) =>
    createElement(Fragment, null, children as never);

  return {
    Dialog: passthrough,
    DialogContent: passthrough,
    DialogHeader: passthrough,
    DialogFooter: passthrough,
    DialogTitle: passthrough,
    DialogDescription: passthrough,
  };
});

vi.mock("next/image", async () => {
  const { createElement } = await import("react");

  return {
    default: ({ src, alt }: { src: string; alt: string }) =>
      createElement("img", { src, alt }),
  };
});

const BILL_ID = "5a0b2f6e-1d5c-4a8f-93a1-0c6f6d8d7e21";

function splitWith(token: string): BillSplit {
  return {
    billSplitId: "c3a1f6a0-8f0b-4e42-a4a7-7b3b1b0a9c11",
    billId: BILL_ID,
    splitMode: "BY_AMOUNT",
    status: "OPEN",
    participants: [
      {
        participantId: "p1",
        participantToken: token,
        displayName: "Ana",
        allocatedAmount: "5000",
        paidAmount: "0",
        status: "PENDING",
      },
      {
        participantId: "p2",
        participantToken: token,
        displayName: "Luis",
        allocatedAmount: "5000",
        paidAmount: "5000",
        status: "PAID",
      },
    ],
  };
}

async function render(token: string) {
  const { SplitBillDialog } = await import("./split-bill-dialog");
  const client = new QueryClient();
  client.setQueryData(["payments", "bill-split", BILL_ID], splitWith(token));

  return renderWithIntl(
    createElement(SplitBillDialog, {
      accessToken: "t",
      billId: BILL_ID,
      remainingAmount: "5000",
      onClose: () => undefined,
    }),
    client,
  );
}

describe("split bill dialog links", () => {
  beforeEach(() => {
    stubLocation("");
    vi.resetModules();
  });

  it("offers QR and copy-link for each participant with a real token", async () => {
    const html = await render("part_abc123");

    expect(html).toContain("Mostrar QR de Ana");
    expect(html).toContain("Copiar enlace de pago");
    expect(html).not.toContain("se ocultan en la vista de soporte");
  });

  it("hides every link control when the participant tokens are redacted, keeping the progress", async () => {
    const html = await render("[oculto]");

    expect(html).toContain("El QR y los enlaces se ocultan en la vista de soporte");
    expect(html).not.toContain("Mostrar QR de");
    expect(html).not.toContain("Copiar enlace de pago");
    expect(html).not.toContain("oculto]");
    expect(html).toContain("Ana");
    expect(html).toContain("1 de 2");
  });

  it("hides them in a view-as tab", async () => {
    enterViewAsTab();
    const html = await render("part_abc123");

    expect(html).toContain("El QR y los enlaces se ocultan en la vista de soporte");
    expect(html).not.toContain("Mostrar QR de");
    expect(html).not.toContain("part_abc123");
  });
});
