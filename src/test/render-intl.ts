import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { type ComponentProps, createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import es from "../../messages/es.json";

export function renderWithIntl(element: ReactElement, client?: QueryClient) {
  const intl: ComponentProps<typeof NextIntlClientProvider> = {
    locale: "es",
    messages: es,
    children: element,
  };
  const tree = createElement(NextIntlClientProvider, intl);

  if (!client) {
    return renderToStaticMarkup(tree);
  }

  const query: ComponentProps<typeof QueryClientProvider> = {
    client,
    children: tree,
  };

  return renderToStaticMarkup(createElement(QueryClientProvider, query));
}
