import { describe, expect, it } from "vitest";
import type { RestaurantAttention } from "@/shared/types/analytics";
import { groupRestaurantAttention } from "./restaurant-attention";

const data: RestaurantAttention = {
  branches: [
    {
      branchId: "b1",
      name: "Centro",
      items: [
        { kind: "PRINTERS_OFFLINE", count: 2, samples: ["Cocina"] },
        { kind: "PAYMENT_ACCOUNT_ERROR", count: 1, samples: ["Mercado Pago"] },
        { kind: "STALE_TABLES", count: 0 },
        { kind: "SOMETHING_NEW", count: 4 },
      ],
    },
    {
      branchId: "b2",
      name: "Costanera",
      items: [{ kind: "PAYMENT_ACCOUNT_ERROR", count: 1, samples: ["Mercado Pago"] }],
    },
    { branchId: "b3", name: "Vitacura", items: [] },
  ],
  lastOrderAt: null,
  lastPaidAt: null,
};

describe("groupRestaurantAttention", () => {
  it("lifts the restaurant-wide payment account error out of the branches and shows it once", () => {
    const groups = groupRestaurantAttention(data);

    expect(groups.restaurantItems).toEqual([
      { kind: "PAYMENT_ACCOUNT_ERROR", count: 1, samples: ["Mercado Pago"] },
    ]);
    expect(groups.branches.map((branch) => branch.items.map((item) => item.kind))).toEqual([
      ["PRINTERS_OFFLINE"],
      [],
      [],
    ]);
  });

  it("drops empty counts and kinds the UI has no label for", () => {
    const kinds = groupRestaurantAttention(data).branches.flatMap((branch) =>
      branch.items.map((item) => item.kind),
    );

    expect(kinds).not.toContain("STALE_TABLES");
    expect(kinds).not.toContain("SOMETHING_NEW");
  });

  it("keeps branch order and ids", () => {
    expect(groupRestaurantAttention(data).branches.map((branch) => branch.branchId)).toEqual([
      "b1",
      "b2",
      "b3",
    ]);
  });

  it("handles a restaurant without active branches", () => {
    expect(
      groupRestaurantAttention({ branches: [], lastOrderAt: null, lastPaidAt: null }),
    ).toEqual({ restaurantItems: [], branches: [] });
  });
});
