"use client";

import { useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ChevronRight, Copy, Plus, Search, Store, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { adminApi } from "@/shared/api/admin-api";
import type {
  RestaurantBootstrapRequest,
  RestaurantBootstrapResponse,
} from "@/shared/types/admin";
import type { RestaurantStatus, RestaurantSummary } from "@/shared/types/analytics";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { RegisterRestaurantForm } from "./register-restaurant-form";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { EmptyState } from "@/shared/ui/empty-state";
import { TextInput } from "@/shared/ui/form-controls";
import { TabBar } from "@/shared/ui/tab-bar";
import { useDebouncedValue } from "@/shared/lib/use-debounced-value";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { formatAppDateTime } from "@/shared/lib/format";

const SEARCH_DEBOUNCE_MS = 300;
const SEARCH_MAX_LENGTH = 80;

type StatusFilter = "ALL" | RestaurantStatus;

const STATUS_FILTERS: { id: StatusFilter; labelKey: string }[] = [
  { id: "ALL", labelKey: "filterAll" },
  { id: "ACTIVE", labelKey: "statusActive" },
  { id: "INACTIVE", labelKey: "statusInactive" },
];

export function RestaurantsDirectory() {
  const t = useTranslations("RestaurantsDirectory");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { accessToken, isClientReady, isPlatformSupport } = useAdminSession();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [created, setCreated] = useState<RestaurantBootstrapResponse | null>(
    null
  );

  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const searchTerm = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);

  const restaurantsQuery = useQuery({
    queryKey: ["admin", "restaurants", "list", filter, searchTerm],
    enabled: isClientReady && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: () =>
      adminApi.listRestaurants(accessToken!, {
        q: searchTerm || undefined,
        status: filter === "ALL" ? undefined : filter,
      }),
  });

  const bootstrapMutation = useMutation({
    mutationFn: (values: RestaurantBootstrapRequest) =>
      adminApi.bootstrapRestaurant(accessToken!, values),
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({
        queryKey: ["admin", "restaurants"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["admin", "platform-metrics"],
      });
      setIsFormOpen(false);
      setCreated(response);
    },
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, t("registerError"))
      );
    },
  });

  const restaurants = restaurantsQuery.data?.items ?? [];
  const total = restaurantsQuery.data?.total ?? restaurants.length;
  const isFiltered = filter !== "ALL" || searchTerm.length > 0;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {t("description")}
          </p>
        </div>
        {isPlatformSupport ? null : (
          <Button
            size="lg"
            onClick={() => setIsFormOpen((open) => !open)}
          >
            {isFormOpen ? <X /> : <Plus />}
            {isFormOpen ? t("closeForm") : t("registerCta")}
          </Button>
        )}
      </header>

      {isFormOpen && !isPlatformSupport ? (
        <RegisterRestaurantForm
          isPending={bootstrapMutation.isPending}
          onSubmit={(values) => bootstrapMutation.mutate(values)}
        />
      ) : null}

      {created ? (
        <CreatedRestaurantNotice
          created={created}
          locale={locale}
          onDismiss={() => setCreated(null)}
        />
      ) : null}

      <div data-tour="restaurants-filters" className="flex flex-wrap items-start gap-3">
        <div className="w-full max-w-sm">
          <div className="relative">
            <label htmlFor="restaurants-search" className="sr-only">
              {t("searchLabel")}
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <TextInput
              id="restaurants-search"
              type="search"
              value={search}
              maxLength={SEARCH_MAX_LENGTH}
              autoComplete="off"
              placeholder={t("searchPlaceholder")}
              aria-describedby="restaurants-search-hint"
              className="pl-9"
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <p
            id="restaurants-search-hint"
            className="mt-1.5 text-xs text-muted-foreground"
          >
            {t("searchHint")}
          </p>
        </div>
        <TabBar
          label={t("filterLabel")}
          idPrefix="restaurants-filter"
          value={filter}
          onChange={setFilter}
          tabs={STATUS_FILTERS.map((entry) => ({
            id: entry.id,
            label: t(entry.labelKey),
          }))}
        />
      </div>

      {restaurantsQuery.isError ? (
        <InlineAlert className="rounded-2xl px-4 py-3 text-sm">
          {t("loadError")}
        </InlineAlert>
      ) : null}

      {restaurantsQuery.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40 w-full rounded-3xl" />
          <Skeleton className="h-40 w-full rounded-3xl" />
          <Skeleton className="h-40 w-full rounded-3xl" />
          <Skeleton className="h-40 w-full rounded-3xl" />
        </div>
      ) : restaurants.length === 0 && !restaurantsQuery.isError ? (
        <EmptyState
          icon={<Store />}
          title={isFiltered ? t("emptyFilteredTitle") : t("emptyTitle")}
          description={
            isFiltered ? t("emptyFilteredDescription") : t("emptyDescription")
          }
          className="py-12"
        />
      ) : (
        <div className="space-y-3">
          {restaurants.length > 0 ? (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {t("showing", { count: restaurants.length, total })}
            </p>
          ) : null}
          <ul
            data-tour="restaurants-list"
            className={
              restaurantsQuery.isPlaceholderData
                ? "grid grid-cols-1 gap-4 opacity-60 transition-opacity md:grid-cols-2"
                : "grid grid-cols-1 gap-4 md:grid-cols-2"
            }
          >
            {restaurants.map((restaurant) => (
              <RestaurantCard
                key={restaurant.restaurantId}
                restaurant={restaurant}
                locale={locale}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

type CreatedRestaurantNoticeProps = {
  created: RestaurantBootstrapResponse;
  locale: string;
  onDismiss: () => void;
};

function CreatedRestaurantNotice({
  created,
  locale,
  onDismiss,
}: CreatedRestaurantNoticeProps) {
  const t = useTranslations("RestaurantsDirectory");
  const loginUrl = `${window.location.origin}/${locale}/r/${created.restaurantSlug}/login`;

  const copyLoginUrl = async () => {
    try {
      await navigator.clipboard.writeText(loginUrl);
      toast.success(t("createdCopied"));
    } catch {
      toast.error(t("registerError"));
    }
  };

  return (
    <section
      role="status"
      className="rounded-3xl border border-primary/25 bg-primary/5 p-6 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">
            {t("createdTitle", { name: created.restaurantName })}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">
            {t("createdDescription")}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-11 shrink-0 pointer-fine:sm:size-8"
          aria-label={t("createdDismiss")}
          onClick={onDismiss}
        >
          <X className="size-4" />
        </Button>
      </div>

      <dl className="mt-4 space-y-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">{t("createdLoginUrl")}</dt>
          <dd className="mt-1 flex items-center gap-2 rounded-2xl border border-border/70 bg-background/60 px-4 py-3">
            <span className="min-w-0 flex-1 truncate">{loginUrl}</span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="size-11 pointer-fine:sm:size-8"
              aria-label={t("createdCopy")}
              onClick={copyLoginUrl}
            >
              <Copy className="size-4" />
            </Button>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{t("createdAdmin")}</dt>
          <dd className="mt-0.5 font-medium">
            {created.firstAdmin.firstName} {created.firstAdmin.lastName} ·{" "}
            {created.firstAdmin.email}
          </dd>
        </div>
      </dl>

      <Link
        href={`/admin/restaurants/${created.restaurantId}`}
        className={cn(buttonVariants({ size: "lg" }), "mt-5 rounded-full")}
      >
        {t("createdOpen")}
        <ChevronRight />
      </Link>
    </section>
  );
}

type RestaurantCardProps = {
  restaurant: RestaurantSummary;
  locale: string;
};

export function RestaurantCard({ restaurant, locale }: RestaurantCardProps) {
  const t = useTranslations("RestaurantsDirectory");
  const createdAt = formatAppDateTime(restaurant.createdAt, locale, {
    dateStyle: "medium",
  });

  return (
    <li>
      <Link
        href={`/admin/restaurants/${restaurant.restaurantId}`}
        aria-label={t("viewDetail", { name: restaurant.name })}
        className="group block cursor-pointer rounded-3xl border border-border/70 bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
      >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold">{restaurant.name}</h2>
          {restaurant.legalName ? (
            <p className="truncate text-sm text-muted-foreground">
              {restaurant.legalName}
            </p>
          ) : null}
          <p className="truncate font-mono text-xs text-muted-foreground">
            {restaurant.slug}
          </p>
        </div>
        <Badge variant={restaurant.status === "ACTIVE" ? "success" : "neutral"}>
          {restaurant.status === "ACTIVE" ? t("statusActive") : t("statusInactive")}
        </Badge>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">{t("branches")}</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">
            {restaurant.branchCount}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{t("staff")}</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">
            {restaurant.staffCount}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{t("currency")}</dt>
          <dd className="mt-0.5 font-semibold">{restaurant.currency}</dd>
        </div>
      </dl>

      <p className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
        {t("since", { date: createdAt })}
        <span className="inline-flex items-center gap-1 font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
          {t("manage")}
          <ChevronRight className="size-3.5" />
        </span>
      </p>
      </Link>
    </li>
  );
}
