import { QueryClient } from "@tanstack/react-query";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/http-client";
import type { SupportSessionItem } from "@/shared/types/platform-team";
import { renderWithIntl } from "@/test/render-intl";
import { OPEN_SESSIONS_KEY, OpenSessionsList } from "./open-sessions-list";

function session(patch: Partial<SupportSessionItem>): SupportSessionItem {
  return {
    sessionId: "30000000-0000-4000-8000-000000000001",
    restaurant: { id: "r1", name: "Casa Sur", slug: "casa-sur" },
    operator: { id: "p1", firstName: "Camila", lastName: "Rojas" },
    reason: "Cliente reporta caja descuadrada",
    startedAt: "2026-12-09T12:00:00.000Z",
    expiresAt: "2026-12-09T12:30:00.000Z",
    endedAt: null,
    status: "ACTIVE",
    ...patch,
  };
}

function render(client: QueryClient) {
  return renderWithIntl(createElement(OpenSessionsList, { accessToken: "tok" }), client);
}

function newClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

describe("OpenSessionsList", () => {
  it("shows a busy state while loading", () => {
    const html = render(newClient());

    expect(html).toContain("Tus vistas abiertas");
    expect(html).toContain('aria-busy="true"');
  });

  it("shows an error with a retry button", () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, retryOnMount: false } },
    });
    client
      .getQueryCache()
      .build(client, { queryKey: OPEN_SESSIONS_KEY })
      .setState({
        status: "error",
        error: new ApiError("boom", 500),
        errorUpdateCount: 1,
        fetchStatus: "idle",
      });
    const html = render(client);

    expect(html).toContain("No pudimos cargar tus vistas abiertas");
    expect(html).toContain("Reintentar");
  });

  it("lists only the active sessions, each with a Terminar button that names the restaurant", () => {
    const client = newClient();
    client.setQueryData(OPEN_SESSIONS_KEY, {
      items: [
        session({}),
        session({
          sessionId: "30000000-0000-4000-8000-000000000002",
          restaurant: { id: "r2", name: "Mar Norte", slug: "mar-norte" },
          status: "ENDED",
          endedAt: "2026-12-09T12:10:00.000Z",
        }),
        session({
          sessionId: "30000000-0000-4000-8000-000000000003",
          restaurant: { id: "r3", name: "Cerro Alto", slug: "cerro-alto" },
          status: "EXPIRED",
        }),
      ],
    });
    const html = render(client);

    expect(html).toContain("Casa Sur");
    expect(html).toContain("Cliente reporta caja descuadrada");
    expect(html).toContain("Terminar");
    expect(html).toContain('aria-label="Terminar la vista de Casa Sur"');
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).not.toContain("Mar Norte");
    expect(html).not.toContain("Cerro Alto");
  });

  it("says there is nothing left to close when no session is active", () => {
    const client = newClient();
    client.setQueryData(OPEN_SESSIONS_KEY, {
      items: [session({ status: "ENDED", endedAt: "2026-12-09T12:10:00.000Z" })],
    });
    const html = render(client);

    expect(html).toContain("Ya no tienes vistas abiertas");
    expect(html).not.toContain("<button");
  });
});
