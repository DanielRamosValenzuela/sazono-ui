import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";

export async function RouteLoading() {
  const t = await getTranslations("Shared");

  return (
    <div aria-busy="true" className="space-y-6">
      <span role="status" className="sr-only">
        {t("loading")}
      </span>
      <div className="space-y-3">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-32 rounded-3xl" />
        <Skeleton className="h-32 rounded-3xl" />
        <Skeleton className="h-32 rounded-3xl" />
      </div>
      <Skeleton className="h-72 w-full rounded-3xl" />
    </div>
  );
}
