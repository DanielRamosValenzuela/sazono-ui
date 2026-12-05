import { describe, expect, it } from "vitest";
import type { MenuDetail, MenuItemDetail, ModifierGroup } from "@/shared/types/menu";
import {
  getCartCount,
  getCartTotal,
  getLineUnitPrice,
  isModifierSelectionValid,
  loadStoredCart,
  ORDER_MAX_LINES,
  ORDER_MAX_QUANTITY,
  reconcileCart,
  saveStoredCart,
  setCartQuantity,
  toggleModifierOption,
  type CartLine,
} from "./cart";

const sizeGroup: ModifierGroup = {
  modifierGroupId: "g-size",
  branchId: "b",
  name: "Tamaño",
  selectionType: "ONE",
  minSelect: 1,
  maxSelect: 1,
  isRequired: true,
  sortOrder: 0,
  options: [
    { modifierOptionId: "o-s", name: "Chico", priceDelta: "0", isAvailable: true, sortOrder: 0, imageUrl: null },
    { modifierOptionId: "o-l", name: "Grande", priceDelta: "1500", isAvailable: true, sortOrder: 1, imageUrl: null },
  ],
};

function item(id: string, price: string, groups: ModifierGroup[] = []): MenuItemDetail {
  return {
    menuItemId: id,
    name: `Item ${id}`,
    description: null,
    price,
    sku: null,
    itemType: "FOOD",
    isAvailable: true,
    sortOrder: 0,
    imageUrl: null,
    translations: [],
    preparationStation: {
      preparationStationId: "s",
      name: "Cocina",
      stationType: "KITCHEN",
      status: "ACTIVE",
    },
    modifierGroups: groups,
  };
}

function menuWith(items: MenuItemDetail[]): MenuDetail {
  return {
    menuId: "m",
    branchId: "b",
    name: "Carta",
    status: "PUBLISHED",
    version: 1,
    defaultLanguage: "es",
    publishedAt: null,
    isDefaultMenu: true,
    categories: [
      {
        menuCategoryId: "c",
        name: "Platos",
        sortOrder: 0,
        status: "ACTIVE",
        parentId: null,
        translations: [],
        items,
      },
    ],
  };
}

describe("cart totals", () => {
  it("adds modifier deltas to the unit price and multiplies by quantity", () => {
    const burger = item("burger", "9000", [sizeGroup]);
    const lines: CartLine[] = [
      { item: burger, quantity: 2, selectedModifierOptionIds: ["o-l"] },
      { item: item("soda", "2500"), quantity: 3, selectedModifierOptionIds: [] },
    ];

    expect(getLineUnitPrice(lines[0])).toBe(10500);
    expect(getCartTotal(lines)).toBe(2 * 10500 + 3 * 2500);
    expect(getCartCount(lines)).toBe(5);
  });
});

describe("setCartQuantity", () => {
  const soda = item("soda", "2500");

  it("adds, updates and removes lines", () => {
    let lines = setCartQuantity([], soda, 2);
    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(2);

    lines = setCartQuantity(lines, soda, 4);
    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(4);

    expect(setCartQuantity(lines, soda, 0)).toEqual([]);
  });

  it("keeps lines with different modifiers or notes apart", () => {
    const burger = item("burger", "9000", [sizeGroup]);
    let lines = setCartQuantity([], burger, 1, ["o-s"]);
    lines = setCartQuantity(lines, burger, 1, ["o-l"]);
    lines = setCartQuantity(lines, burger, 1, ["o-l"], "sin cebolla");

    expect(lines).toHaveLength(3);
  });

  it("caps the quantity and the number of lines", () => {
    expect(setCartQuantity([], item("a", "1"), 999)[0].quantity).toBe(ORDER_MAX_QUANTITY);

    let lines: CartLine[] = [];
    for (let index = 0; index < ORDER_MAX_LINES + 5; index++) {
      lines = setCartQuantity(lines, item(`i${index}`, "1"), 1);
    }
    expect(lines).toHaveLength(ORDER_MAX_LINES);
  });
});

describe("modifier selection", () => {
  const burger = item("burger", "9000", [sizeGroup]);

  it("requires a choice for required groups", () => {
    expect(isModifierSelectionValid(burger, [])).toBe(false);
    expect(isModifierSelectionValid(burger, ["o-s"])).toBe(true);
  });

  it("replaces the choice in single-select groups", () => {
    expect(toggleModifierOption(sizeGroup, ["o-s"], "o-l")).toEqual(["o-l"]);
    expect(toggleModifierOption(sizeGroup, ["o-l"], "o-l")).toEqual([]);
  });

  it("respects maxSelect in multi-select groups", () => {
    const extras: ModifierGroup = {
      ...sizeGroup,
      modifierGroupId: "g-extra",
      selectionType: "MANY",
      minSelect: 0,
      maxSelect: 1,
      isRequired: false,
      options: [
        { modifierOptionId: "e1", name: "Queso", priceDelta: "500", isAvailable: true, sortOrder: 0, imageUrl: null },
        { modifierOptionId: "e2", name: "Tocino", priceDelta: "800", isAvailable: true, sortOrder: 1, imageUrl: null },
      ],
    };
    const plural = { ...extras, maxSelect: 2 };

    expect(toggleModifierOption(plural, ["e1", "e2"], "e1")).toEqual(["e2"]);
    expect(toggleModifierOption({ ...plural, maxSelect: 1, selectionType: "MANY" }, ["e1"], "e2")).toEqual(["e2"]);
  });
});

describe("reconcileCart", () => {
  it("drops lines whose item or option is no longer available", () => {
    const burger = item("burger", "9000", [sizeGroup]);
    const lines: CartLine[] = [{ item: burger, quantity: 1, selectedModifierOptionIds: ["o-l"] }];
    const unavailable = { ...burger, isAvailable: false };

    const result = reconcileCart(lines, menuWith([unavailable]));

    expect(result.lines).toEqual([]);
    expect(result.removedNames).toEqual(["Item burger"]);
    expect(result.changed).toBe(true);
  });

  it("flags price changes and refreshes the item", () => {
    const soda = item("soda", "2500");
    const lines: CartLine[] = [{ item: soda, quantity: 1, selectedModifierOptionIds: [] }];

    const result = reconcileCart(lines, menuWith([{ ...soda, price: "3000" }]));

    expect(result.priceChanged).toBe(true);
    expect(result.lines[0].item.price).toBe("3000");
  });

  it("reports no change when the menu is identical", () => {
    const soda = item("soda", "2500");
    const lines: CartLine[] = [{ item: soda, quantity: 1, selectedModifierOptionIds: [] }];

    const result = reconcileCart(lines, menuWith([soda]));

    expect(result.changed).toBe(false);
    expect(result.lines).toEqual(lines);
  });
});

describe("stored cart", () => {
  it("round trips per table and ignores corrupt data", () => {
    const soda = item("soda", "2500");
    const lines: CartLine[] = [{ item: soda, quantity: 2, selectedModifierOptionIds: [] }];

    saveStoredCart("tok", { lines, notes: "sin hielo" });
    expect(loadStoredCart("tok")).toEqual({ lines, notes: "sin hielo" });
    expect(loadStoredCart("other")).toEqual({ lines: [], notes: "" });

    window.sessionStorage.setItem("sazono:qr-cart:bad", "{not json");
    expect(loadStoredCart("bad")).toEqual({ lines: [], notes: "" });
  });

  it("clears the entry when the cart is emptied", () => {
    saveStoredCart("tok", { lines: [], notes: "x" });
    expect(window.sessionStorage.getItem("sazono:qr-cart:tok")).not.toBeNull();

    saveStoredCart("tok", { lines: [], notes: "" });
    expect(window.sessionStorage.getItem("sazono:qr-cart:tok")).toBeNull();
  });
});
