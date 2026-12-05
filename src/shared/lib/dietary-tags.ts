export const DIETARY_TAGS = [
  "GLUTEN",
  "LACTOSE",
  "NUTS",
  "EGG",
  "SEAFOOD",
  "VEGETARIAN",
  "VEGAN",
  "SPICY",
] as const;

export type DietaryTag = (typeof DIETARY_TAGS)[number];

export function sameTags(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((tag) => b.includes(tag));
}

export const ALLERGEN_TAGS = [
  "GLUTEN",
  "LACTOSE",
  "NUTS",
  "EGG",
  "SEAFOOD",
] as const;

export type DietaryFilterId =
  | "VEGETARIAN"
  | "VEGAN"
  | "SPICY"
  | "GLUTEN_FREE"
  | "LACTOSE_FREE"
  | "NUTS_FREE"
  | "EGG_FREE"
  | "SEAFOOD_FREE";

export const DIETARY_FILTERS: ReadonlyArray<{
  id: DietaryFilterId;
  mode: "include" | "exclude";
  tags: readonly DietaryTag[];
}> = [
  { id: "VEGETARIAN", mode: "include", tags: ["VEGETARIAN", "VEGAN"] },
  { id: "VEGAN", mode: "include", tags: ["VEGAN"] },
  { id: "SPICY", mode: "include", tags: ["SPICY"] },
  { id: "GLUTEN_FREE", mode: "exclude", tags: ["GLUTEN"] },
  { id: "LACTOSE_FREE", mode: "exclude", tags: ["LACTOSE"] },
  { id: "NUTS_FREE", mode: "exclude", tags: ["NUTS"] },
  { id: "EGG_FREE", mode: "exclude", tags: ["EGG"] },
  { id: "SEAFOOD_FREE", mode: "exclude", tags: ["SEAFOOD"] },
];

export function matchesDietaryFilters(
  tags: readonly string[] | undefined,
  selected: readonly DietaryFilterId[]
): boolean {
  const own = tags ?? [];
  return selected.every((id) => {
    const filter = DIETARY_FILTERS.find((candidate) => candidate.id === id);
    if (!filter) {
      return true;
    }
    const hit = filter.tags.some((tag) => own.includes(tag));
    return filter.mode === "include" ? hit : !hit;
  });
}

export function availableDietaryFilters(
  items: ReadonlyArray<{ dietaryTags?: readonly string[] }>
): DietaryFilterId[] {
  return DIETARY_FILTERS.filter((filter) =>
    items.some((item) =>
      filter.tags.some((tag) => item.dietaryTags?.includes(tag))
    )
  ).map((filter) => filter.id);
}

export function filterCategoriesByDietary<
  T extends { items: ReadonlyArray<{ dietaryTags?: readonly string[] }> },
>(categories: T[], selected: readonly DietaryFilterId[]): T[] {
  if (selected.length === 0) {
    return categories;
  }
  return categories.map((category) => ({
    ...category,
    items: category.items.filter((item) =>
      matchesDietaryFilters(item.dietaryTags, selected)
    ),
  }));
}
