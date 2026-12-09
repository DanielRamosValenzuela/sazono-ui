import type { BrowserContext, Page, Request, Route } from "@playwright/test";

export type MockReply = {
  status?: number;
  json?: unknown;
  headers?: Record<string, string>;
};

export type MockHandler = MockReply | ((request: Request) => MockReply);

export type RecordedCall = {
  method: string;
  path: string;
  headers: Record<string, string>;
  body: unknown;
};

const PREFIX = "/api/backend";

export async function installBackend(
  page: Page | BrowserContext,
  handlers: Record<string, MockHandler>
) {
  const calls: RecordedCall[] = [];
  const unmocked: RecordedCall[] = [];

  await page.route(`**${PREFIX}/**`, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.slice(PREFIX.length);
    const method = request.method();
    const recorded: RecordedCall = {
      method,
      path: `${path}${url.search}`,
      headers: request.headers(),
      body: request.postDataJSON() ?? null,
    };
    calls.push(recorded);

    const handler = handlers[`${method} ${path}`];

    if (!handler) {
      unmocked.push(recorded);
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ message: "Sin mock en las pruebas e2e", code: "E2E_NOT_MOCKED" }),
      });
      return;
    }

    const reply = typeof handler === "function" ? handler(request) : handler;
    await route.fulfill({
      status: reply.status ?? 200,
      contentType: "application/json",
      headers: reply.headers,
      body: JSON.stringify(reply.json ?? null),
    });
  });

  return {
    calls,
    unmockedWrites: () => unmocked.filter((call) => call.method !== "GET"),
    callsTo: (method: string, path: string) =>
      calls.filter((call) => call.method === method && call.path.split("?")[0] === path),
  };
}
