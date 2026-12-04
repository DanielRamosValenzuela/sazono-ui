import type { CategoryNode } from "@/shared/lib/menu-tree";
import type { MenuCategoryDetail, MenuItemDetail } from "@/shared/types/menu";

const ALLERGEN_TAGS = ["GLUTEN", "LACTOSE", "NUTS", "EGG", "SEAFOOD"] as const;

export function normalizeSearchText(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(query: string) {
  const normalized = normalizeSearchText(query);
  return normalized ? normalized.split(" ") : [];
}

function itemHaystack(
  item: MenuItemDetail,
  pathNames: string[],
  dietaryLabel: (tag: string) => string,
) {
  return normalizeSearchText(
    [
      item.name,
      item.description ?? "",
      ...pathNames,
      ...(item.dietaryTags ?? []).map(dietaryLabel),
    ].join(" "),
  );
}

export function filterMenuCategories(
  categories: CategoryNode<MenuCategoryDetail>[],
  query: string,
  dietaryLabel: (tag: string) => string,
): CategoryNode<MenuCategoryDetail>[] {
  const tokens = tokenize(query);

  if (tokens.length === 0) {
    return categories;
  }

  const filter = (
    nodes: CategoryNode<MenuCategoryDetail>[],
    parentNames: string[],
  ): CategoryNode<MenuCategoryDetail>[] =>
    nodes.flatMap((node) => {
      const pathNames = [...parentNames, node.name];
      const items = node.items.filter((item) => {
        const haystack = itemHaystack(item, pathNames, dietaryLabel);
        return tokens.every((token) => haystack.includes(token));
      });
      const children = filter(node.children, pathNames);

      return items.length > 0 || children.length > 0
        ? [{ ...node, items, children }]
        : [];
    });

  return filter(categories, []);
}

export function countMenuItems(
  categories: CategoryNode<MenuCategoryDetail>[],
): number {
  return categories.reduce(
    (total, node) => total + node.items.length + countMenuItems(node.children),
    0,
  );
}

export function queryMatchesAllergen(
  query: string,
  dietaryLabel: (tag: string) => string,
) {
  const tokens = tokenize(query);

  if (tokens.length === 0) {
    return false;
  }

  const labelWords = ALLERGEN_TAGS.map(
    (tag) => new Set(normalizeSearchText(dietaryLabel(tag)).split(" ")),
  );
  const distinctWords = labelWords.flatMap((words) =>
    [...words].filter((word) => !labelWords.every((other) => other.has(word))),
  );

  return tokens.some((token) =>
    distinctWords.some((word) => word.startsWith(token)),
  );
}
