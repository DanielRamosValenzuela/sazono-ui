"use client";

import { useId, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ban, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AvailabilitySwitch } from "@/features/menu-availability/ui/availability-switch";
import { useMenuAvailability } from "@/features/menu-availability/model/use-menu-availability";
import { publishedMenuOptions } from "@/widgets/floor-console/model/published-menu";
import { pollInterval } from "@/shared/lib/poll-interval";
import { BottomSheet } from "@/shared/ui/bottom-sheet";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { TextInput } from "@/shared/ui/form-controls";
import type { MenuDetail, ModifierGroup } from "@/shared/types/menu";

const SOLD_OUT_REFETCH_INTERVAL = 60_000;
const MAX_SEARCH_RESULTS = 40;

type AvailabilityRow = {
  kind: "item" | "option";
  id: string;
  name: string;
  context: string;
  isAvailable: boolean;
};

function collectOptions(
  groups: ModifierGroup[],
  into: Map<string, AvailabilityRow>
) {
  for (const group of groups) {
    for (const option of group.options) {
      if (!into.has(option.modifierOptionId)) {
        into.set(option.modifierOptionId, {
          kind: "option",
          id: option.modifierOptionId,
          name: option.name,
          context: group.name,
          isAvailable: option.isAvailable,
        });
      }

      if (option.childGroups) {
        collectOptions(option.childGroups, into);
      }
    }
  }
}

function collectRows(menu: MenuDetail | null | undefined, stationId: string) {
  const items: AvailabilityRow[] = [];
  const options = new Map<string, AvailabilityRow>();

  for (const category of menu?.categories ?? []) {
    for (const item of category.items) {
      if (stationId && item.preparationStation.preparationStationId !== stationId) {
        continue;
      }

      items.push({
        kind: "item",
        id: item.menuItemId,
        name: item.name,
        context: category.name,
        isAvailable: item.isAvailable,
      });
      collectOptions(item.modifierGroups, options);
    }
  }

  return [...items, ...options.values()];
}

type SoldOutPanelProps = {
  accessToken: string;
  branchId: string;
  stationId: string;
  enabled: boolean;
};

export function SoldOutPanel({
  accessToken,
  branchId,
  stationId,
  enabled,
}: SoldOutPanelProps) {
  const t = useTranslations("KitchenBoard");
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const availability = useMenuAvailability(accessToken);

  const menuQuery = useQuery({
    ...publishedMenuOptions(accessToken, branchId),
    enabled: enabled && Boolean(accessToken) && Boolean(branchId),
    refetchInterval: pollInterval(SOLD_OUT_REFETCH_INTERVAL),
  });

  const rows = useMemo(
    () => collectRows(menuQuery.data, stationId),
    [menuQuery.data, stationId]
  );
  const soldOut = useMemo(() => rows.filter((row) => !row.isAvailable), [rows]);
  const term = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      term
        ? rows
            .filter((row) => row.name.toLowerCase().includes(term))
            .slice(0, MAX_SEARCH_RESULTS)
        : soldOut,
    [rows, soldOut, term]
  );

  const close = () => {
    setOpen(false);
    setSearch("");
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        data-tour="kitchen-sold-out"
        className="min-h-11 rounded-full px-4"
        onClick={() => setOpen(true)}
      >
        <Ban className="size-4" aria-hidden="true" />
        {t("soldOutButton")}
        {menuQuery.data ? (
          <span
            className={cn(
              "inline-flex min-w-6 items-center justify-center rounded-full px-1.5 text-sm font-semibold tabular-nums",
              soldOut.length > 0
                ? "bg-destructive/15 text-destructive"
                : "bg-muted text-muted-foreground"
            )}
          >
            {soldOut.length}
          </span>
        ) : null}
      </Button>

      {open ? (
        <BottomSheet onClose={close} labelledBy={titleId}>
          <div className="space-y-4">
            <div className="pr-10">
              <h2 id={titleId} className="font-heading text-xl font-bold">
                {t("soldOutTitle")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("soldOutDescription")}
              </p>
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <TextInput
                type="search"
                aria-label={t("soldOutSearchLabel")}
                placeholder={t("soldOutSearchPlaceholder")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="pl-10"
              />
            </div>

            {menuQuery.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full rounded-2xl" />
                <Skeleton className="h-12 w-full rounded-2xl" />
              </div>
            ) : menuQuery.isError ? (
              <InlineAlert className="flex flex-wrap items-center gap-3">
                <span className="min-w-0 flex-1">{t("soldOutLoadError")}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 rounded-full"
                  onClick={() => void menuQuery.refetch()}
                >
                  {t("ticketsRetry")}
                </Button>
              </InlineAlert>
            ) : !menuQuery.data ? (
              <EmptyState description={t("soldOutNoMenu")} />
            ) : visible.length === 0 ? (
              <EmptyState
                description={term ? t("soldOutNoResults") : t("soldOutEmpty")}
              />
            ) : (
              <ul className="divide-y divide-border/60" aria-live="polite">
                {visible.map((row) => (
                  <li
                    key={`${row.kind}-${row.id}`}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "text-base font-medium break-words",
                          !row.isAvailable && "text-muted-foreground line-through"
                        )}
                      >
                        {row.name}
                      </p>
                      <p className="text-sm break-words text-muted-foreground">
                        {row.kind === "option"
                          ? t("soldOutOptionOf", { group: row.context })
                          : row.context}
                      </p>
                    </div>
                    <AvailabilitySwitch
                      checked={row.isAvailable}
                      disabled={availability.pendingIds.has(row.id)}
                      label={t("soldOutSwitchLabel", { name: row.name })}
                      onChange={(next) =>
                        void (row.kind === "item"
                          ? availability.toggleItem(row.id, row.name, next)
                          : availability.toggleOption(row.id, row.name, next))
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </BottomSheet>
      ) : null}
    </>
  );
}
