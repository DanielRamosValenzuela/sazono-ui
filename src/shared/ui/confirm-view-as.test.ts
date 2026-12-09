import { NextIntlClientProvider } from "next-intl";
import { type ComponentProps, createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "../../../messages/es.json";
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

function withIntl(children: ReactNode) {
  const props: ComponentProps<typeof NextIntlClientProvider> = {
    locale: "es",
    messages: es,
    children,
  };

  return renderToStaticMarkup(createElement(NextIntlClientProvider, props));
}

async function renderConfirmButton() {
  const { ConfirmButton } = await import("./confirm-button");

  const props: ComponentProps<typeof ConfirmButton> = {
    confirmLabel: "Seguro",
    onConfirm: () => undefined,
    children: "Eliminar",
  };

  return withIntl(createElement(ConfirmButton, props));
}

async function renderConfirmDialog() {
  const { ConfirmDialog } = await import("./confirm-dialog");

  return withIntl(
    createElement(ConfirmDialog, {
      open: true,
      onOpenChange: () => undefined,
      title: "Eliminar mesa",
      onConfirm: () => undefined,
    })
  );
}

describe("confirmations in a view-as tab", () => {
  beforeEach(() => {
    stubLocation("");
    vi.resetModules();
  });

  it("disables ConfirmButton and explains why", async () => {
    enterViewAsTab();
    const html = await renderConfirmButton();

    expect(html).toMatch(/<button[^>]*\sdisabled=""[^>]*>Eliminar<\/button>/);
    expect(html).toContain('title="Estás en la vista de soporte, que es de solo lectura');
  });

  it("leaves ConfirmButton alone in a normal tab", async () => {
    const html = await renderConfirmButton();

    expect(html).not.toMatch(/\sdisabled=""/);
    expect(html).not.toContain("solo lectura");
  });

  it("disables the confirm action of ConfirmDialog and shows the read-only note", async () => {
    enterViewAsTab();
    const html = await renderConfirmDialog();

    expect(html).toContain("solo lectura");
    expect(html).toMatch(/<button[^>]*\sdisabled=""[^>]*>Confirmar<\/button>/);
  });
});
