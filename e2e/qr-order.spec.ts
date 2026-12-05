import { expect, test } from "@playwright/test";
import { installBackend } from "./support/backend";
import { publishedMenu, QR_TOKEN, SPICY_BURGER_ID } from "./support/fixtures";

const base = `/qr/tables/${QR_TOKEN}`;

test("el comensal arma y envía un pedido", async ({ page }) => {
  const backend = await installBackend(page, {
    [`GET ${base}/menu`]: { json: publishedMenu() },
    [`GET ${base}/orders`]: { json: [] },
    [`GET ${base}/bill`]: { json: null },
    [`POST ${base}/orders`]: {
      status: 201,
      json: {
        orderId: "00000000-0000-4000-8000-0000000000aa",
        status: "SUBMITTED",
        orderTotalAmount: "18000",
        createdAt: "2026-12-04T12:00:00.000Z",
        items: [],
      },
    },
  });

  await page.goto(`/es/qr?table=${QR_TOKEN}`);

  await expect(page.getByRole("heading", { level: 1, name: "Café E2E" })).toBeVisible();
  await expect(page.getByText("Hamburguesa picante")).toBeVisible();

  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await page.getByRole("button", { name: "Agregar uno más de Hamburguesa picante" }).click();
  await expect(page.getByText("$18.000")).toBeVisible();

  await page.getByRole("button", { name: "Pedir", exact: true }).click();
  await page.getByRole("button", { name: "Enviar pedido", exact: true }).click();
  await page.getByRole("button", { name: "Enviar y pagar" }).click();

  await expect(page.getByText("¡Recibimos tu pedido!")).toBeVisible();

  const [order] = backend.callsTo("POST", `${base}/orders`);
  expect(order.body).toEqual({ items: [{ menuItemId: SPICY_BURGER_ID, quantity: 2 }] });
  expect(order.headers["idempotency-key"]).toMatch(/\S{8,}/);
  expect(backend.unmockedWrites()).toEqual([]);
});

test("un código QR desconocido no muestra la carta", async ({ page }) => {
  await installBackend(page, {
    [`GET ${base}/menu`]: { status: 404, json: { message: "Mesa no encontrada" } },
    [`GET ${base}/orders`]: { status: 404, json: { message: "Mesa no encontrada" } },
    [`GET ${base}/bill`]: { status: 404, json: { message: "Mesa no encontrada" } },
  });

  await page.goto(`/es/qr?table=${QR_TOKEN}`);

  await expect(page.getByRole("heading", { name: "No pudimos encontrar tu mesa" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Volver a intentar" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Agregar" })).toHaveCount(0);
});

test("si la carta cambió al enviar, avisa y no deja el pedido a medias", async ({ page }) => {
  await installBackend(page, {
    [`GET ${base}/menu`]: { json: publishedMenu() },
    [`GET ${base}/orders`]: { json: [] },
    [`GET ${base}/bill`]: { json: null },
    [`POST ${base}/orders`]: { status: 409, json: { message: "Ítem no disponible" } },
  });

  await page.goto(`/es/qr?table=${QR_TOKEN}`);
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await page.getByRole("button", { name: "Pedir", exact: true }).click();
  await page.getByRole("button", { name: "Enviar pedido", exact: true }).click();
  await page.getByRole("button", { name: "Enviar y pagar" }).click();

  await expect(
    page.getByText("Actualizamos la carta. Revisa tu pedido e inténtalo de nuevo.")
  ).toBeVisible();
  await expect(page.getByText("¡Recibimos tu pedido!")).toHaveCount(0);
});

test("sin código de mesa pide escanear el QR", async ({ page }) => {
  await installBackend(page, {});

  await page.goto("/es/qr");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Agregar" })).toHaveCount(0);
});
