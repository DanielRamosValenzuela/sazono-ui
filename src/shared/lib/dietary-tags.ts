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
