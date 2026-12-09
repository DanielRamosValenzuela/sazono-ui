import { createElement } from "react";
import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FloorTable } from "@/shared/types/floor";
import { renderWithIntl } from "@/test/render-intl";
import { enterViewAsTab, stubLocation } from "@/test/view-as-tab";

vi.mock("next/image", async () => {
  const { createElement } = await import("react");

  return {
    default: ({ src, alt }: { src: string; alt: string }) =>
      createElement("img", { src, alt }),
  };
});

const table = {
  tableId: "9d7c4f10-6c1c-4e0e-8f55-1f7d5c2a7b11",
  name: "Mesa 5",
  code: "M5",
  qrToken: "qr_9f2c1a7b",
} as unknown as FloorTable;

async function renderCard(value: FloorTable) {
  const { QrPrintCard } = await import("./table-qr-print-sheet");

  return renderWithIntl(
    createElement(QrPrintCard, { table: value, branchName: "Centro" }),
    new QueryClient(),
  );
}

describe("table QR print card", () => {
  beforeEach(() => {
    stubLocation("");
    vi.resetModules();
  });

  it("prints the scan hint for a real token", async () => {
    const html = await renderCard(table);

    expect(html).toContain("Escanea para pedir");
    expect(html).not.toContain("se ocultan en la vista de soporte");
  });

  it("shows the hidden note instead of a QR when the token is redacted", async () => {
    const html = await renderCard({ ...table, qrToken: "[oculto]" });

    expect(html).toContain("El QR y los enlaces se ocultan en la vista de soporte");
    expect(html).not.toContain("Escanea para pedir");
    expect(html).not.toContain("<img");
  });

  it("shows the hidden note inside a view-as tab even with a token", async () => {
    enterViewAsTab();
    const html = await renderCard(table);

    expect(html).toContain("El QR y los enlaces se ocultan en la vista de soporte");
    expect(html).not.toContain("<img");
  });
});
