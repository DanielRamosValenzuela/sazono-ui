import type {
  MenuDetail,
  MenuItemDetail,
  ModifierGroup,
  ModifierOption,
} from "@/shared/types/menu";

export const MAX_LINE_QUANTITY = 50;

export interface CartLine {
  item: MenuItemDetail;
  quantity: number;
  selectedModifierOptionIds: string[];
  note?: string;
}

export const CART_LINE_NOTE_MAX_LENGTH = 200;
export const CART_LINE_MAX_QUANTITY = MAX_LINE_QUANTITY;

function getLineKey(
  menuItemId: string,
  selectedModifierOptionIds: string[],
  note = ""
) {
  return `${menuItemId}::${[...selectedModifierOptionIds].sort().join(",")}::${note}`;
}

export function getCartLineKey(line: CartLine) {
  return getLineKey(
    line.item.menuItemId,
    line.selectedModifierOptionIds,
    line.note
  );
}

export function getCartQuantity(
  lines: CartLine[],
  menuItemId: string,
  selectedModifierOptionIds: string[] = [],
  note = ""
) {
  const key = getLineKey(menuItemId, selectedModifierOptionIds, note);
  return lines.find((line) => getCartLineKey(line) === key)?.quantity ?? 0;
}

export function getCartCount(lines: CartLine[]) {
  return lines.reduce((total, line) => total + line.quantity, 0);
}

export function getItemTotalQuantity(lines: CartLine[], menuItemId: string) {
  return lines
    .filter((line) => line.item.menuItemId === menuItemId)
    .reduce((total, line) => total + line.quantity, 0);
}

export interface FlatModifierOption {
  option: ModifierOption;
  path: string[];
  isLeaf: boolean;
}

export function flattenOptions(groups: ModifierGroup[]): ModifierOption[] {
  return groups.flatMap((group) =>
    group.options.flatMap((option) => [
      option,
      ...flattenOptions(option.childGroups ?? []),
    ])
  );
}

function collectSelected(
  groups: ModifierGroup[],
  selectedIds: string[],
  parentPath: string[]
): FlatModifierOption[] {
  return groups.flatMap((group) =>
    group.options
      .filter((option) => selectedIds.includes(option.modifierOptionId))
      .flatMap((option) => {
        const path = [...parentPath, option.name];
        const children = collectSelected(option.childGroups ?? [], selectedIds, path);
        const hasChildren = children.length > 0;
        return [{ option, path, isLeaf: !hasChildren }, ...children];
      })
  );
}

export function getLineUnitPrice(line: CartLine) {
  const priceDelta = collectSelected(
    line.item.modifierGroups,
    line.selectedModifierOptionIds,
    []
  ).reduce((total, entry) => total + Number(entry.option.priceDelta), 0);

  return Number(line.item.price) + priceDelta;
}

export function getCartTotal(lines: CartLine[]) {
  return lines.reduce(
    (total, line) => total + getLineUnitPrice(line) * line.quantity,
    0
  );
}

export const ORDER_MAX_QUANTITY = MAX_LINE_QUANTITY;
export const ORDER_MAX_LINES = 50;
export const ORDER_MAX_NOTES = 500;

export function setCartQuantity(
  lines: CartLine[],
  item: MenuItemDetail,
  quantity: number,
  selectedModifierOptionIds: string[] = [],
  note = ""
): CartLine[] {
  const key = getLineKey(item.menuItemId, selectedModifierOptionIds, note);
  quantity = Math.min(quantity, ORDER_MAX_QUANTITY);

  if (quantity <= 0) {
    return lines.filter((line) => getCartLineKey(line) !== key);
  }

  const exists = lines.some((line) => getCartLineKey(line) === key);

  if (!exists) {
    if (lines.length >= ORDER_MAX_LINES) {
      return lines;
    }
    return [
      ...lines,
      { item, quantity, selectedModifierOptionIds, ...(note ? { note } : {}) },
    ];
  }

  return lines.map((line) =>
    getCartLineKey(line) === key ? { ...line, quantity } : line
  );
}

export function setCartLineNote(
  lines: CartLine[],
  target: CartLine,
  note: string
): CartLine[] {
  return lines.map((line) =>
    line === target ? { ...line, note: note || undefined } : line
  );
}

export function isSingleChoiceGroup(group: ModifierGroup) {
  return group.selectionType === "ONE" || group.maxSelect === 1;
}

export function getGroupEffectiveMin(group: ModifierGroup) {
  return group.isRequired ? Math.max(group.minSelect, 1) : group.minSelect;
}

function areGroupsValid(groups: ModifierGroup[], selectedIds: string[]): boolean {
  return groups.every((group) => {
    const selected = group.options.filter((option) =>
      selectedIds.includes(option.modifierOptionId)
    );

    if (selected.length < getGroupEffectiveMin(group)) {
      return false;
    }

    if (group.maxSelect !== null && selected.length > group.maxSelect) {
      return false;
    }

    return selected.every((option) =>
      areGroupsValid(option.childGroups ?? [], selectedIds)
    );
  });
}

export function isModifierSelectionValid(item: MenuItemDetail, selectedIds: string[]) {
  return areGroupsValid(item.modifierGroups, selectedIds);
}

export function getFirstMissingGroup(
  groups: ModifierGroup[],
  selectedIds: string[]
): ModifierGroup | null {
  for (const group of groups) {
    const selected = group.options.filter((option) =>
      selectedIds.includes(option.modifierOptionId)
    );

    if (selected.length < getGroupEffectiveMin(group)) {
      return group;
    }

    for (const option of selected) {
      const missing = getFirstMissingGroup(option.childGroups ?? [], selectedIds);
      if (missing) {
        return missing;
      }
    }
  }

  return null;
}

function withoutDescendants(option: ModifierOption, ids: string[]) {
  const descendants = new Set(
    flattenOptions(option.childGroups ?? []).map((child) => child.modifierOptionId)
  );
  return ids.filter((id) => !descendants.has(id));
}

export function toggleModifierOption(
  group: ModifierGroup,
  current: string[],
  optionId: string
) {
  const option = group.options.find((candidate) => candidate.modifierOptionId === optionId);

  if (current.includes(optionId)) {
    const remaining = current.filter((id) => id !== optionId);
    return option ? withoutDescendants(option, remaining) : remaining;
  }

  const optionIdsInGroup = group.options.map((candidate) => candidate.modifierOptionId);

  if (isSingleChoiceGroup(group)) {
    const replaced = group.options.reduce(
      (ids, candidate) =>
        ids.includes(candidate.modifierOptionId)
          ? withoutDescendants(candidate, ids.filter((id) => id !== candidate.modifierOptionId))
          : ids,
      current
    );
    return [...replaced, optionId];
  }

  if (group.maxSelect !== null) {
    const countInGroup = current.filter((id) => optionIdsInGroup.includes(id)).length;
    if (countInGroup >= group.maxSelect) {
      return current;
    }
  }

  return [...current, optionId];
}

export function getLineModifierPaths(line: CartLine) {
  return collectSelected(line.item.modifierGroups, line.selectedModifierOptionIds, [])
    .filter((entry) => entry.isLeaf)
    .map((entry) => entry.path.join(" > "));
}

export function getLineModifierSummary(line: CartLine) {
  return getLineModifierPaths(line).join(", ");
}

export function getSelectionUnitPrice(item: MenuItemDetail, selectedIds: string[]) {
  return getLineUnitPrice({ item, quantity: 1, selectedModifierOptionIds: selectedIds });
}

export interface CartReconciliation {
  lines: CartLine[];
  removedNames: string[];
  priceChanged: boolean;
  changed: boolean;
}

export function reconcileCart(
  lines: CartLine[],
  menu: MenuDetail
): CartReconciliation {
  const items = new Map(
    menu.categories.flatMap((category) =>
      category.items.map((item) => [item.menuItemId, item] as const)
    )
  );
  const kept: CartLine[] = [];
  const removedNames: string[] = [];
  let priceChanged = false;
  let changed = false;

  for (const line of lines) {
    const fresh = items.get(line.item.menuItemId);
    const options = fresh ? flattenOptions(fresh.modifierGroups) : [];
    const stillValid =
      fresh?.isAvailable &&
      line.selectedModifierOptionIds.every((id) =>
        options.some(
          (option) => option.modifierOptionId === id && option.isAvailable
        )
      );

    if (!fresh || !stillValid) {
      removedNames.push(line.item.name);
      changed = true;
      continue;
    }

    if (fresh === line.item) {
      kept.push(line);
      continue;
    }

    const next = { ...line, item: fresh };
    changed = true;
    priceChanged ||= getLineUnitPrice(next) !== getLineUnitPrice(line);
    kept.push(next);
  }

  return { lines: kept, removedNames, priceChanged, changed };
}

const CART_STORAGE_PREFIX = "sazono:qr-cart:";

export interface StoredCart {
  lines: CartLine[];
  notes: string;
}

export function loadStoredCart(qrToken: string): StoredCart {
  try {
    const raw = window.sessionStorage.getItem(CART_STORAGE_PREFIX + qrToken);
    const parsed = raw ? (JSON.parse(raw) as Partial<StoredCart>) : null;

    return {
      lines: Array.isArray(parsed?.lines)
        ? parsed.lines.filter(
            (line) =>
              typeof line?.item?.menuItemId === "string" &&
              Array.isArray(line.selectedModifierOptionIds) &&
              line.quantity > 0
          )
        : [],
      notes: typeof parsed?.notes === "string" ? parsed.notes : "",
    };
  } catch {
    return { lines: [], notes: "" };
  }
}

export function saveStoredCart(qrToken: string, cart: StoredCart) {
  try {
    const key = CART_STORAGE_PREFIX + qrToken;

    if (cart.lines.length === 0 && cart.notes === "") {
      window.sessionStorage.removeItem(key);
      return;
    }

    window.sessionStorage.setItem(key, JSON.stringify(cart));
  } catch {
    return;
  }
}
