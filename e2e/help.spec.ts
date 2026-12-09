import { expect, test } from "@playwright/test";
import { installBackend, type MockHandler } from "./support/backend";
import { BRANCH_ID, seedStaffSession, staffProfile } from "./support/fixtures";
import { collectPageErrors } from "./support/page-errors";

const floorRoutes: Record<string, MockHandler> = {
  "GET /auth/me": { json: staffProfile("WAITER") },
  "GET /branches": { json: [] },
  "GET /floor/zones": { json: [] },
  "GET /floor/tables": { json: [] },
  [`GET /billing/branches/${BRANCH_ID}/open-bills`]: { json: [] },
  "GET /orders/branch-ready-summary": { json: [] },
  [`GET /branches/${BRANCH_ID}/cash-sessions/current`]: { json: { session: null } },
};

test("sin sesión, el centro de ayuda abre en Comensal y oculta las pestañas internas", async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await installBackend(page, {});

  await page.goto("/es/ayuda");

  await expect(page.getByRole("heading", { level: 1, name: "Centro de ayuda" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Comensal" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("tab", { name: "Mesero" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Plataforma" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Soporte" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Volver al inicio" })).toHaveAttribute(
    "href",
    "/es",
  );
  expect(errors).toEqual([]);
});

test("las pestañas cambian de perfil y quedan en la URL", async ({ page }) => {
  await installBackend(page, {});

  await page.goto("/es/ayuda");
  await page.getByRole("tab", { name: "Caja" }).click();

  await expect(page.getByRole("tab", { name: "Caja" })).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/audience=cashier/);
});

test("un enlace a una guía que no existe muestra el aviso y vuelve al listado", async ({ page }) => {
  await installBackend(page, {});

  await page.goto("/es/ayuda?a=waiter.no-existe");

  await expect(page.getByText("No encontramos esta guía")).toBeVisible();
  await page.getByRole("link", { name: "Ver todas las guías" }).first().click();
  await expect(page).not.toHaveURL(/a=/);
  await expect(page.getByRole("tab", { name: "Comensal" })).toBeVisible();
});

test("el mesero ve su pestaña por defecto y vuelve a la app", async ({ page }) => {
  await seedStaffSession(page, "WAITER");
  await installBackend(page, floorRoutes);

  await page.goto("/es/ayuda");

  await expect(page.getByRole("tab", { name: "Mesero" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("tab", { name: "Plataforma" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Volver a la app" })).toHaveAttribute(
    "href",
    "/es/staff",
  );
});

test("el lanzador abre el panel, busca y se cierra con Escape devolviendo el foco", async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await seedStaffSession(page, "WAITER");
  await installBackend(page, floorRoutes);

  await page.goto("/es/staff");

  const launcher = page.getByRole("button", { name: "Abrir la ayuda" });
  await expect(launcher).toBeVisible();
  await expect(launcher).toHaveAttribute("aria-expanded", "false");

  await launcher.click();

  const panel = page.getByRole("dialog", { name: "Ayuda" });
  await expect(panel).toBeVisible();
  await expect(launcher).toHaveAttribute("aria-expanded", "true");
  await expect(panel.getByText("Ayuda para esta pantalla")).toBeVisible();
  await expect(panel.getByRole("link", { name: "Abrir el centro de ayuda" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(launcher).toBeFocused();

  await launcher.click();
  await page.getByRole("searchbox", { name: "Buscar en la ayuda" }).fill("cuenta");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/es\/ayuda\?q=cuenta&back=%2Fstaff$/);
  await expect(page.getByRole("link", { name: "Volver" })).toHaveAttribute("href", "/es/staff");
  expect(errors).toEqual([]);
});
