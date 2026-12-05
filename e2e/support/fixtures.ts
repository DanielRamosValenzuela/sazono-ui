import type { Page } from "@playwright/test";
import type { AuthenticatedProfile, AuthResponse, BranchRole } from "../../src/shared/types/auth";
import type { MenuDetail } from "../../src/shared/types/menu";

export const BRANCH_ID = "00000000-0000-4000-8000-0000000000b1";
export const QR_TOKEN = "e2e-table-token";
export const SPICY_BURGER_ID = "00000000-0000-4000-8000-00000000a001";

export function staffProfile(role: BranchRole): AuthenticatedProfile {
  return {
    authIdentityId: "00000000-0000-4000-8000-0000000000a1",
    profileType: "staff",
    profileId: "00000000-0000-4000-8000-0000000000c1",
    email: "mesero@e2e.cl",
    firstName: "Camila",
    lastName: "Rojas",
    restaurantId: "00000000-0000-4000-8000-0000000000d1",
    restaurantSlug: "cafe-e2e",
    isRestaurantOwner: false,
    branchRoles: [
      { branchId: BRANCH_ID, branchName: "Sucursal Centro", role, branchStatus: "ACTIVE" },
    ],
  };
}

export function authResponse(role: BranchRole): AuthResponse {
  return {
    accessToken: "e2e-access-token",
    refreshToken: "e2e-refresh-token",
    tokenType: "Bearer",
    expiresIn: "15m",
    expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    user: staffProfile(role),
  };
}

export async function seedStaffSession(page: Page, role: BranchRole) {
  const session = authResponse(role);
  await page.addInitScript((state) => {
    window.localStorage.setItem(
      "sazono-admin-session",
      JSON.stringify({ state, version: 0 })
    );
  }, {
    accessToken: session.accessToken,
    accessTokenExpiresAt: session.expiresAt,
    refreshToken: session.refreshToken,
    user: session.user,
  });
}

export function publishedMenu(): MenuDetail {
  return {
    menuId: "00000000-0000-4000-8000-0000000000e1",
    branchId: BRANCH_ID,
    name: "Carta",
    status: "PUBLISHED",
    version: 1,
    defaultLanguage: "es",
    publishedAt: "2026-12-01T12:00:00.000Z",
    isDefaultMenu: true,
    qrOrderingEnabled: true,
    restaurantName: "Café E2E",
    branchName: "Sucursal Centro",
    table: { code: "M7", name: "Mesa 7" },
    categories: [
      {
        menuCategoryId: "00000000-0000-4000-8000-0000000000f1",
        name: "Sandwiches",
        sortOrder: 0,
        status: "ACTIVE",
        parentId: null,
        translations: [],
        items: [
          {
            menuItemId: SPICY_BURGER_ID,
            name: "Hamburguesa picante",
            description: "Con ají verde y queso",
            price: "9000",
            sku: null,
            itemType: "FOOD",
            isAvailable: true,
            sortOrder: 0,
            imageUrl: null,
            translations: [],
            preparationStation: {
              preparationStationId: "00000000-0000-4000-8000-0000000000a9",
              name: "Cocina",
              stationType: "KITCHEN",
              status: "ACTIVE",
            },
            modifierGroups: [],
          },
        ],
      },
    ],
  };
}
