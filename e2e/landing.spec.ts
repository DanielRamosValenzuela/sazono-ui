import { expect, test } from "@playwright/test";
import { collectPageErrors } from "./support/page-errors";

test("la portada carga en español con su acceso para clientes", async ({ page }) => {
  const errors = collectPageErrors(page);

  const response = await page.goto("/es");

  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('a[href$="/ingresar"]').first()).toHaveAttribute(
    "href",
    "/es/ingresar"
  );
  expect(errors).toEqual([]);
});

test("la portada en inglés enlaza al acceso en inglés", async ({ page }) => {
  await page.goto("/en");

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('a[href$="/ingresar"]').first()).toHaveAttribute(
    "href",
    "/en/ingresar"
  );
});

test("una ruta inexistente responde 404 con su página", async ({ page }) => {
  const response = await page.goto("/es/no-existe");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
