import { expect, test, type Page } from "@playwright/test";
import { installBackend, type MockReply } from "./support/backend";

const RESTAURANT_ID = "00000000-0000-4000-8000-0000000000d1";
const STAFF_ID = "00000000-0000-4000-8000-0000000000c1";
const PLATFORM_KEY = "sazono-admin-session";
const RESET_PATH = `/restaurants/${RESTAURANT_ID}/staff/${STAFF_ID}/password-reset`;
const TEMPORARY_PASSWORD = "Kq7mTz4RpWx2";
const REASON = "La administradora perdió su correo; verificada por videollamada con el dueño.";
const EMAIL = "ana@resto.cl";

function platformProfile(platformRole: "OWNER" | "SUPPORT") {
  return {
    authIdentityId: "00000000-0000-4000-8000-0000000000a9",
    profileType: "platform_admin",
    profileId: "00000000-0000-4000-8000-0000000000a8",
    email: "camila@sazono.cl",
    firstName: "Camila",
    lastName: "Rojas",
    restaurantId: null,
    platformRole,
    branchRoles: [],
  };
}

const restaurantDetail = {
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
  staff: [
    {
      staffUserId: STAFF_ID,
      email: EMAIL,
      firstName: "Ana",
      lastName: "Diaz",
      status: "ACTIVE",
      branchRoles: [],
      isRestaurantOwner: false,
      hasPin: true,
      pinLockedUntil: null,
      approvalPinLockedUntil: null,
      emailLoginLockedSeconds: 0,
      lastActiveAt: null,
      lastResetEmail: null,
      resetRequestsLastHour: 0,
      pushDevices: [],
    },
  ],
};

async function openRestaurant(
  page: Page,
  platformRole: "OWNER" | "SUPPORT",
  reset: MockReply = { json: { staffUserId: STAFF_ID, email: EMAIL, temporaryPassword: TEMPORARY_PASSWORD } }
) {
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
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: (text: string) => {
          (window as unknown as { copiedText: string }).copiedText = text;
          return Promise.resolve();
        },
      },
    });
  }, PLATFORM_KEY);

  const backend = await installBackend(page, {
    [`GET /restaurants/${RESTAURANT_ID}`]: { json: restaurantDetail },
    "GET /auth/me": { json: platformProfile(platformRole) },
    [`POST ${RESET_PATH}`]: reset,
  });

  await page.goto(`/es/admin/restaurants/${RESTAURANT_ID}`);

  return backend;
}

async function fillForm(page: Page) {
  const dialog = page.getByRole("dialog");

  await dialog.getByLabel("Motivo").fill(REASON);
  await dialog.getByLabel("Escribe el correo de la persona para confirmar").fill(EMAIL);

  return dialog;
}

const trigger = (page: Page) => page.getByRole("button", { name: "Restablecer acceso de Ana Diaz" });

test("el propietario ve el botón en la tarjeta de la persona activa", async ({ page }) => {
  await openRestaurant(page, "OWNER");

  await expect(trigger(page)).toBeVisible();
});

test("soporte no ve el botón ni puede abrir el diálogo", async ({ page }) => {
  const backend = await openRestaurant(page, "SUPPORT");

  await expect(page.getByText("Ana Diaz")).toBeVisible();
  await expect(trigger(page)).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(backend.callsTo("POST", RESET_PATH)).toEqual([]);
});

test("el éxito muestra la clave una sola vez: Escape no cierra antes de copiar y Listo, cerrar deja el formulario vacío", async ({
  page,
}) => {
  const backend = await openRestaurant(page, "OWNER");

  await trigger(page).click();

  const dialog = await fillForm(page);
  const submit = dialog.getByRole("button", { name: "Restablecer acceso", exact: true });

  await expect(submit).toBeEnabled();
  await submit.click();

  await expect(dialog.getByRole("heading", { name: "Clave temporal de Ana Diaz" })).toBeVisible();
  await expect(dialog.getByText(TEMPORARY_PASSWORD)).toHaveCount(1);
  await expect(dialog.getByText("Se muestra una sola vez.", { exact: false })).toBeVisible();

  const resets = backend.callsTo("POST", RESET_PATH);

  expect(resets).toHaveLength(1);
  expect(resets[0].body).toEqual({ reason: REASON, confirmEmail: EMAIL });
  expect(resets[0].headers.authorization).toBe("Bearer platform-token");

  await page.keyboard.press("Escape");
  await expect(dialog.getByText(TEMPORARY_PASSWORD)).toBeVisible();

  await dialog.getByRole("button", { name: "Copiar clave" }).click();
  await expect(dialog.getByRole("button", { name: "Clave copiada" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { copiedText?: string }).copiedText)).toBe(
    TEMPORARY_PASSWORD
  );

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(TEMPORARY_PASSWORD)).toHaveCount(0);
  await expect(trigger(page)).toBeFocused();

  await trigger(page).click();

  const reopened = page.getByRole("dialog");

  await expect(reopened.getByLabel("Motivo")).toHaveValue("");
  await expect(reopened.getByLabel("Escribe el correo de la persona para confirmar")).toHaveValue("");
  await expect(page.getByText(TEMPORARY_PASSWORD)).toHaveCount(0);
  expect(backend.callsTo("POST", RESET_PATH)).toHaveLength(1);
});

test("Listo, cerrar cierra aunque no se haya copiado y al reabrir no queda la clave", async ({ page }) => {
  await openRestaurant(page, "OWNER");

  await trigger(page).click();

  const dialog = await fillForm(page);

  await dialog.getByRole("button", { name: "Restablecer acceso", exact: true }).click();
  await expect(dialog.getByText(TEMPORARY_PASSWORD)).toBeVisible();

  await dialog.getByRole("button", { name: "Listo, cerrar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText(TEMPORARY_PASSWORD)).toHaveCount(0);

  await trigger(page).click();

  const reopened = page.getByRole("dialog");

  await expect(reopened.getByLabel("Motivo")).toHaveValue("");
  await expect(reopened.getByLabel("Escribe el correo de la persona para confirmar")).toHaveValue("");
  await expect(page.getByText(TEMPORARY_PASSWORD)).toHaveCount(0);
  const stored = await page.evaluate(() =>
    JSON.stringify([{ ...window.localStorage }, { ...window.sessionStorage }, window.location.href])
  );

  expect(stored).not.toContain(TEMPORARY_PASSWORD);
});

test("409 STAFF_IDENTITY_SHARED muestra el mensaje y deja el formulario editable", async ({ page }) => {
  const backend = await openRestaurant(page, "OWNER", {
    status: 409,
    json: {
      statusCode: 409,
      error: "Conflict",
      code: "STAFF_IDENTITY_SHARED",
      message: "La identidad se comparte.",
    },
  });

  await trigger(page).click();

  const dialog = await fillForm(page);
  const submit = dialog.getByRole("button", { name: "Restablecer acceso", exact: true });

  await submit.click();

  await expect(dialog.getByText(/Esta cuenta también pertenece a otro restaurante/)).toBeVisible();
  await expect(dialog.getByLabel("Motivo")).toBeEnabled();
  await expect(dialog.getByLabel("Motivo")).toHaveValue(REASON);
  await expect(dialog.getByLabel("Escribe el correo de la persona para confirmar")).toHaveValue(EMAIL);
  await expect(submit).toBeEnabled();
  await expect(dialog.getByText(TEMPORARY_PASSWORD)).toHaveCount(0);
  expect(backend.callsTo("POST", RESET_PATH)).toHaveLength(1);
});
