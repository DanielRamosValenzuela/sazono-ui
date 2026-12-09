import { expect, test, type Page } from "@playwright/test";
import { installBackend } from "./support/backend";
import { BRANCH_ID, staffProfile } from "./support/fixtures";
import { collectPageErrors } from "./support/page-errors";

const SESSION_ID = "00000000-0000-4000-8000-0000000000e5";
const RESTAURANT_ID = "00000000-0000-4000-8000-0000000000d1";
const HANDOFF_KEY = `sazono-view-as-handoff:${SESSION_ID}`;
const PLATFORM_KEY = "sazono-admin-session";

function viewAsProfile(expiresAt: string) {
  return {
    ...staffProfile("ADMIN"),
    profileId: SESSION_ID,
    firstName: "Ana",
    lastName: "Soporte Sazono",
    isRestaurantOwner: true,
    viewAs: {
      sessionId: SESSION_ID,
      restaurantName: "Café E2E",
      operatorFirstName: "Ana",
      expiresAt,
      readOnly: true,
    },
  };
}

function handoff(expiresAt: string) {
  return {
    sessionId: SESSION_ID,
    accessToken: "support-token",
    expiresAt,
    restaurant: { id: RESTAURANT_ID, name: "Café E2E", slug: "cafe-e2e" },
    operatorFirstName: "Ana",
  };
}

async function seedHandoffAndPlatformSession(page: Page, expiresAt: string) {
  await page.addInitScript(
    ({ key, value, platformKey }) => {
      if (!window.sessionStorage.getItem("sazono-view-as-meta") && !window.localStorage.getItem("seeded")) {
        window.localStorage.setItem("seeded", "1");
        window.localStorage.setItem(key, JSON.stringify(value));
        window.localStorage.setItem(
          platformKey,
          JSON.stringify({
            state: {
              accessToken: "platform-token",
              accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
              refreshToken: "platform-refresh",
              user: null,
            },
            version: 0,
          })
        );
      }
    },
    { key: HANDOFF_KEY, value: handoff(expiresAt), platformKey: PLATFORM_KEY }
  );
}

const endCurrent = {
  json: { sessionId: SESSION_ID, endedAt: new Date().toISOString() },
};

test("la pestaña de Ver como consume el handoff, muestra el aviso y sale sin tocar la sesión de plataforma", async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  const expiresAt = new Date(Date.now() + 30 * 60_000).toISOString();
  await seedHandoffAndPlatformSession(page, expiresAt);
  const backend = await installBackend(page, {
    "GET /auth/me": { json: viewAsProfile(expiresAt) },
    "POST /support-sessions/current/end": endCurrent,
  });

  await page.goto(`/es/admin?viewAs=${SESSION_ID}`);

  const banner = page.getByRole("status").filter({ hasText: "Viendo Café E2E como Soporte Sazono" });
  await expect(banner).toBeVisible();
  await expect(banner).toContainText("solo lectura");
  await expect(banner).toContainText(/vence en \d+:\d{2}/);
  await expect(page).not.toHaveURL(/viewAs=/);

  const stored = await page.evaluate((key) => ({
    handoff: window.localStorage.getItem(key),
    platform: window.localStorage.getItem("sazono-admin-session"),
    viewAsSession: window.sessionStorage.getItem("sazono-view-as-session"),
  }), HANDOFF_KEY);
  expect(stored.handoff).toBeNull();
  expect(stored.platform).toContain("platform-token");
  expect(stored.viewAsSession).toContain("support-token");
  expect(stored.viewAsSession).not.toContain("refreshToken\":\"");

  const me = backend.callsTo("GET", "/auth/me");
  expect(me.length).toBeGreaterThan(0);
  expect(me[0].headers.authorization).toBe("Bearer support-token");

  await banner.getByRole("button", { name: "Salir de la vista" }).click();

  await expect(page.getByRole("heading", { name: "La vista terminó" })).toBeVisible();
  expect(backend.callsTo("POST", "/support-sessions/current/end")).toHaveLength(1);
  expect(backend.callsTo("POST", "/support-sessions/current/end")[0].headers.authorization).toBe(
    "Bearer support-token"
  );
  const writes = backend.calls.filter((call) => call.method !== "GET");
  expect(writes.map((call) => call.path)).toEqual(["/support-sessions/current/end"]);
  expect(await page.evaluate(() => window.localStorage.getItem("sazono-admin-session"))).toContain(
    "platform-token"
  );
  expect(errors).toEqual([]);
});

test("al vencer el token la vista termina sola y no queda una pantalla a medias", async ({ page }) => {
  const expiresAt = new Date(Date.now() + 3_000).toISOString();
  await seedHandoffAndPlatformSession(page, expiresAt);
  const backend = await installBackend(page, {
    "GET /auth/me": { json: viewAsProfile(expiresAt) },
  });

  await page.goto(`/es/admin?viewAs=${SESSION_ID}`);

  await expect(page.getByRole("status").filter({ hasText: "Viendo Café E2E" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "La vista terminó" })).toBeVisible({
    timeout: 10_000,
  });
  await expect(page.getByText(/La vista de Café E2E terminó después de/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Cerrar esta pestaña" })).toBeVisible();
  expect(backend.callsTo("POST", "/auth/refresh")).toEqual([]);
});

test("en la vista de solo lectura no se envía ninguna escritura", async ({ page }) => {
  const expiresAt = new Date(Date.now() + 30 * 60_000).toISOString();
  await seedHandoffAndPlatformSession(page, expiresAt);
  const backend = await installBackend(page, {
    "GET /auth/me": { json: viewAsProfile(expiresAt) },
    "GET /branches": { json: [{ branchId: BRANCH_ID, name: "Sucursal Centro", status: "ACTIVE" }] },
  });

  await page.goto(`/es/admin/team?viewAs=${SESSION_ID}`);

  await expect(page.getByRole("status").filter({ hasText: "Viendo Café E2E" })).toBeVisible();
  const submit = page.getByRole("button", { name: "Agregar al equipo" });
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAttribute("title", /solo lectura/);
  expect(backend.calls.filter((call) => call.method !== "GET")).toEqual([]);
});

test("el dueño o soporte inicia Ver como: pide motivo, abre otra pestaña y deja la sesión de plataforma intacta", async ({
  page,
}) => {
  const expiresAt = new Date(Date.now() + 30 * 60_000).toISOString();
  await page.addInitScript((platformKey) => {
    window.localStorage.setItem(
      platformKey,
      JSON.stringify({
        state: {
          accessToken: "platform-token",
          accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
          refreshToken: "platform-refresh",
          user: null,
        },
        version: 0,
      })
    );
  }, PLATFORM_KEY);
  const platformProfile = {
    authIdentityId: "00000000-0000-4000-8000-0000000000a9",
    profileType: "platform_admin",
    profileId: "00000000-0000-4000-8000-0000000000a8",
    email: "ana@sazono.cl",
    firstName: "Ana",
    lastName: "Dueña",
    restaurantId: null,
    platformRole: "OWNER",
    branchRoles: [],
  };
  const backend = await installBackend(page.context(), {
    "GET /restaurants/00000000-0000-4000-8000-0000000000d1": {
      json: {
        restaurantId: RESTAURANT_ID,
        name: "Café E2E",
        legalName: null,
        slug: "cafe-e2e",
        branchQuota: 2,
        status: "ACTIVE",
        currency: "CLP",
        timezone: "America/Santiago",
        defaultLanguage: "es",
        createdAt: "2026-12-01T12:00:00.000Z",
        branches: [],
        staff: [],
      },
    },
    "POST /platform/support-sessions": {
      status: 201,
      json: handoff(expiresAt),
    },
    "GET /auth/me": (request) =>
      request.headers().authorization === "Bearer support-token"
        ? { json: viewAsProfile(expiresAt) }
        : { json: platformProfile },
  });

  await page.goto(`/es/admin/restaurants/${RESTAURANT_ID}`);
  await page.getByRole("button", { name: "Ver como este restaurante" }).click();

  const submit = page.getByRole("button", { name: "Abrir la vista" });
  await expect(submit).toBeDisabled();
  await page.getByLabel("Motivo").fill("corto");
  await expect(submit).toBeDisabled();
  await page.getByLabel("Motivo").fill("El dueño pidió ayuda con su carta");
  await expect(submit).toBeEnabled();

  const popupPromise = page.context().waitForEvent("page");
  await submit.click();
  const popup = await popupPromise;

  await expect(
    popup.getByRole("status").filter({ hasText: "Viendo Café E2E como Soporte Sazono" })
  ).toBeVisible();
  await expect(popup).not.toHaveURL(/viewAs=/);
  const created = backend.callsTo("POST", "/platform/support-sessions");
  expect(created).toHaveLength(1);
  expect(created[0].body).toEqual({
    restaurantId: RESTAURANT_ID,
    reason: "El dueño pidió ayuda con su carta",
  });
  expect(created[0].headers.authorization).toBe("Bearer platform-token");
  expect(await page.evaluate(() => window.localStorage.getItem("sazono-admin-session"))).toContain(
    "platform-token"
  );
  expect(await page.evaluate(() => window.localStorage.getItem("sazono-admin-session"))).not.toContain(
    "support-token"
  );
});
