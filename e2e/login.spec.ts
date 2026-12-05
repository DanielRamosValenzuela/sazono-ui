import { expect, test } from "@playwright/test";
import { installBackend } from "./support/backend";
import { authResponse, BRANCH_ID, staffProfile } from "./support/fixtures";

const restaurant = { name: "Café E2E", isActive: true };

test("buscar el restaurante, entrar y llegar al salón", async ({ page }) => {
  const backend = await installBackend(page, {
    "GET /restaurants/search": { json: [{ name: "Café E2E", slug: "cafe-e2e" }] },
    "GET /restaurants/by-slug/cafe-e2e": { json: restaurant },
    "POST /auth/login": { json: authResponse("WAITER") },
    "GET /auth/me": { json: staffProfile("WAITER") },
    "GET /branches": { json: [] },
    "GET /floor/zones": { json: [] },
    "GET /floor/tables": { json: [] },
    "GET /orders/branch-ready-summary": { json: [] },
    [`GET /branches/${BRANCH_ID}/cash-sessions/current`]: { json: { session: null } },
  });

  await page.goto("/es/ingresar");
  await page.getByRole("textbox").fill("cafe");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await page.getByRole("link", { name: "Café E2E" }).click();

  await expect(page).toHaveURL(/\/es\/r\/cafe-e2e\/login$/);
  await page.getByLabel("Correo electrónico").fill("mesero@e2e.cl");
  await page.getByLabel("Contraseña", { exact: true }).fill("secreto-1234");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();

  await expect(page).toHaveURL(/\/es\/staff$/);
  expect(backend.callsTo("POST", "/auth/login")[0].body).toMatchObject({
    email: "mesero@e2e.cl",
    password: "secreto-1234",
    profileType: "staff",
    restaurantSlug: "cafe-e2e",
  });
  expect(backend.unmockedWrites()).toEqual([]);
});

test("credenciales incorrectas muestran el error y no abren sesión", async ({ page }) => {
  await installBackend(page, {
    "GET /restaurants/by-slug/cafe-e2e": { json: restaurant },
    "POST /auth/login": {
      status: 401,
      json: { statusCode: 401, message: "Credenciales inválidas" },
    },
  });

  await page.goto("/es/r/cafe-e2e/login");
  await page.getByLabel("Correo electrónico").fill("mesero@e2e.cl");
  await page.getByLabel("Contraseña", { exact: true }).fill("incorrecta");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();

  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => window.localStorage.getItem("sazono-admin-session"))).toBeNull();
});

test("un restaurante inexistente ofrece buscar de nuevo", async ({ page }) => {
  await installBackend(page, {
    "GET /restaurants/by-slug/fantasma": { status: 404, json: { message: "No existe" } },
  });

  await page.goto("/es/r/fantasma/login");

  await expect(page.getByRole("heading", { name: "No encontramos este restaurante" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Buscar mi restaurante" })).toHaveAttribute(
    "href",
    /\/ingresar$/
  );
});
