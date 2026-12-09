import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const loading = () => <Skeleton className="h-48 w-full rounded-3xl" />;

export const RestaurantAttentionCard = dynamic(
  () =>
    import("./restaurant-attention-card").then(
      (module) => module.RestaurantAttentionCard
    ),
  { ssr: false, loading }
);

export const RestaurantActivityCard = dynamic(
  () =>
    import("./restaurant-activity-card").then(
      (module) => module.RestaurantActivityCard
    ),
  { ssr: false, loading }
);

export const RestaurantFeeCard = dynamic(
  () =>
    import("./restaurant-fee-card").then((module) => module.RestaurantFeeCard),
  { ssr: false, loading }
);
