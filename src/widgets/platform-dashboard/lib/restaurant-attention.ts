import {
  ATTENTION_KINDS,
  type AttentionItem,
  type RestaurantAttention,
} from "@/shared/types/analytics";

const RESTAURANT_WIDE_KIND = "PAYMENT_ACCOUNT_ERROR";

function isShown(item: AttentionItem) {
  return (
    item.count > 0 && (ATTENTION_KINDS as readonly string[]).includes(item.kind)
  );
}

export function groupRestaurantAttention(data: RestaurantAttention) {
  const shown = data.branches.map((branch) => ({
    branchId: branch.branchId,
    name: branch.name,
    items: branch.items.filter(isShown),
  }));
  const restaurantItem = shown
    .flatMap((branch) => branch.items)
    .find((item) => item.kind === RESTAURANT_WIDE_KIND);

  return {
    restaurantItems: restaurantItem ? [restaurantItem] : [],
    branches: shown.map((branch) => ({
      ...branch,
      items: branch.items.filter((item) => item.kind !== RESTAURANT_WIDE_KIND),
    })),
  };
}
