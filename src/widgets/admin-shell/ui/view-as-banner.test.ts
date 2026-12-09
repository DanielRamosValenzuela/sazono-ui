import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import en from "../../../../messages/en.json";
import es from "../../../../messages/es.json";
import { futureIso, SESSION_ID } from "@/test/view-as-tab";
import type { ViewAsInfo } from "@/shared/types/auth";
import { ViewAsBanner } from "./view-as-banner";

const viewAs: ViewAsInfo = {
  sessionId: SESSION_ID,
  restaurantName: "Café Central",
  operatorFirstName: "Lucía",
  expiresAt: futureIso(25),
  readOnly: true,
};

function render(locale: "es" | "en") {
  const queryProps: ComponentProps<typeof QueryClientProvider> = {
    client: new QueryClient(),
    children: createElement(ViewAsBanner, { viewAs }),
  };
  const intlProps: ComponentProps<typeof NextIntlClientProvider> = {
    locale,
    messages: locale === "es" ? es : en,
    children: createElement(QueryClientProvider, queryProps),
  };

  return renderToStaticMarkup(createElement(NextIntlClientProvider, intlProps));
}

describe("ViewAsBanner", () => {
  it("is a polite status with the restaurant, read-only and a countdown", () => {
    const html = render("es");

    expect(html).toContain('role="status"');
    expect(html).toContain("Viendo Café Central como Soporte Sazono");
    expect(html).toContain("solo lectura");
    expect(html).toMatch(/vence en \d+:\d{2}/);
  });

  it("keeps the ticking countdown out of the live region announcements", () => {
    expect(render("es")).toContain('aria-live="off"');
  });

  it("offers an exit button", () => {
    const html = render("es");

    expect(html).toContain("<button");
    expect(html).toContain("Salir de la vista");
  });

  it("speaks English with the same structure", () => {
    const html = render("en");

    expect(html).toContain("Viewing Café Central as Sazono Support");
    expect(html).toContain("read-only");
    expect(html).toMatch(/expires in \d+:\d{2}/);
    expect(html).toContain("Leave the view");
  });
});
