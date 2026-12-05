import { expect, test } from "@playwright/test";
import type { FloorTable } from "../src/shared/types/floor";
import { installBackend, type MockHandler } from "./support/backend";
import { BRANCH_ID, seedStaffSession, staffProfile } from "./support/fixtures";
import { collectPageErrors } from "./support/page-errors";

function table(code: string, occupied: boolean): FloorTable {
  return {
    tableId: `00000000-0000-4000-8000-00000000${code.padStart(4, "0")}`,
    branchId: BRANCH_ID,
    code,
    name: `Mesa ${code}`,
    capacity: 4,
    status: occupied ? "OCCUPIED" : "AVAILABLE",
    qrToken: `qr-${code}`,
    zoneId: null,
    currentSession: occupied
      ? {
          tableSessionId: `00000000-0000-4000-8000-0000000f${code.padStart(4, "0")}`,
          status: "OPEN",
          openedBySource: "WAITER",
          openedAt: new Date(Date.now() - 12 * 60_000).toISOString(),
          assignedStaffUserId: null,
          guestCount: 2,
        }
      : null,
  };
}

const floorRoutes: Record<string, MockHandler> = {
  "GET /auth/me": { json: staffProfile("WAITER") },
  "GET /branches": { json: [] },
  "GET /floor/zones": { json: [] },
  [`GET /billing/branches/${BRANCH_ID}/open-bills`]: { json: [] },
  "GET /orders/branch-ready-summary": { json: [] },
  [`GET /branches/${BRANCH_ID}/cash-sessions/current`]: { json: { session: null } },
};

test("el mesero ve el salón con sus mesas libres y ocupadas", async ({ page }) => {
  const errors = collectPageErrors(page);
  await seedStaffSession(page, "WAITER");
  const backend = await installBackend(page, {
    ...floorRoutes,
    "GET /floor/tables": { json: [table("1", false), table("2", true)] },
  });

  await page.goto("/es/staff");

  await expect(page.getByRole("button", { name: /^1, Disponible/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^2, Ocupada, abierta hace \d+m/ })).toBeVisible();
  expect(backend.callsTo("GET", "/floor/tables")[0].headers.authorization).toBe(
    "Bearer e2e-access-token"
  );
  expect(backend.unmockedWrites()).toEqual([]);
  expect(errors).toEqual([]);
});

test("un salón sin mesas muestra el estado vacío", async ({ page }) => {
  await seedStaffSession(page, "WAITER");
  await installBackend(page, { ...floorRoutes, "GET /floor/tables": { json: [] } });

  await page.goto("/es/staff");

  await expect(
    page.getByText("Todavía no hay mesas en esta sucursal", { exact: false })
  ).toBeVisible();
});

test("si el servidor falla, el salón avisa en vez de quedar en blanco", async ({ page }) => {
  await seedStaffSession(page, "WAITER");
  await installBackend(page, {
    ...floorRoutes,
    "GET /floor/tables": { status: 503, json: { message: "Servicio no disponible" } },
  });

  await page.goto("/es/staff");

  await expect(page.getByText("No pudimos cargar las mesas")).toBeVisible();
});

test("sin sesión, el salón no muestra mesas", async ({ page }) => {
  const backend = await installBackend(page, {});

  await page.goto("/es/staff");

  await expect(page.getByRole("heading", { name: "Inicia sesión para continuar" })).toBeVisible();
  expect(backend.callsTo("GET", "/floor/tables")).toEqual([]);
});

test("un usuario de cocina va directo al tablero de cocina", async ({ page }) => {
  await seedStaffSession(page, "KITCHEN");
  await installBackend(page, {
    "GET /auth/me": { json: staffProfile("KITCHEN") },
  });

  await page.goto("/es/staff");

  await expect(page).toHaveURL(/\/es\/staff\/kitchen$/);
});
