import { createTranslator } from "next-intl";
import { type ComponentProps, createElement } from "react";
import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "../../../../messages/es.json";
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

vi.mock("@/i18n/navigation", () => ({ Link: "a" }));

const table = {
  tableId: "9d7c4f10-6c1c-4e0e-8f55-1f7d5c2a7b11",
  name: "Mesa 5",
  code: "M5",
  qrToken: "qr_9f2c1a7b",
} as unknown as FloorTable;

async function render(value: FloorTable) {
  const { TableQrCard } = await import("./floor-console");
  const t = createTranslator({
    locale: "es",
    messages: es,
    namespace: "FloorConsole",
  }) as unknown as ComponentProps<typeof TableQrCard>["t"];

  return renderWithIntl(
    createElement(TableQrCard, { t, table: value, onPrint: vi.fn() }),
    new QueryClient(),
  );
}

describe("table QR card", () => {
  beforeEach(() => {
    stubLocation("");
    vi.resetModules();
  });

  it("offers download, print and copy for a real token", async () => {
    const html = await render(table);

    expect(html).toContain("Descargar");
    expect(html).toContain("qr_9f2c1a7b");
    expect(html).not.toContain("se ocultan en la vista de soporte");
  });

  it("hides the QR, the token and every link control when the token is redacted", async () => {
    const html = await render({ ...table, qrToken: "[oculto]" });

    expect(html).toContain("El QR y los enlaces se ocultan en la vista de soporte");
    expect(html).toContain("M5");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("oculto]");
    expect(html).not.toContain("%5Boculto");
  });

  it("hides them in a view-as tab", async () => {
    enterViewAsTab();
    const html = await render(table);

    expect(html).toContain("El QR y los enlaces se ocultan en la vista de soporte");
    expect(html).not.toContain("qr_9f2c1a7b");
    expect(html).not.toContain("<button");
  });
});
