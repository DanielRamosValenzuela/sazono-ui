"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { SafeImage } from "@/shared/ui/safe-image";
import { CalendarClock, CookingPot, Minus, Plus, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DietaryFilterBar, DietaryFilterEmpty } from "./dietary-filter-bar";
import {
  MAX_LINE_QUANTITY,
  getCartQuantity,
  getItemTotalQuantity,
  type CartLine,
} from "@/shared/lib/cart";
import { formatMoney } from "@/shared/lib/format";
import { DietaryTagBadges } from "@/shared/ui/dietary-tag-badges";
import {
  DIETARY_FILTERS,
  availableDietaryFilters,
  filterCategoriesByDietary,
  type DietaryFilterId,
} from "@/shared/lib/dietary-tags";
import {
  buildVisibleCategoryTree,
  flattenCategoryTree,
  type CategoryNode,
} from "@/shared/lib/menu-tree";
import { EmptyState } from "@/shared/ui/empty-state";
import type { MenuCategoryDetail, MenuDetail, MenuItemDetail } from "@/shared/types/menu";
import { DIETARY_TAGS, type DietaryTag } from "@/shared/lib/dietary-tags";
import {
  countMenuItems,
  filterMenuCategories,
  queryMatchesAllergen,
} from "../lib/menu-search";
import { MenuSearchField } from "./menu-search-field";

type MenuViewProps = {
  menu: MenuDetail;
  cart?: CartLine[];
  onSetQuantity?: (item: MenuItemDetail, quantity: number) => void;
  onCustomize?: (item: MenuItemDetail) => void;
  readOnly?: boolean;
};

const HEADING_TAGS = ["h2", "h3", "h4"] as const;
const ITEM_TAGS = ["h3", "h4", "h5"] as const;
const HEADING_CLASSES = [
  "font-heading text-2xl font-bold text-foreground",
  "font-heading text-lg font-bold text-foreground",
  "font-heading text-base font-semibold text-foreground",
] as const;

function categoryAnchorId(menuCategoryId: string) {
  return `qr-category-${menuCategoryId}`;
}

type MenuItemRowProps = {
  item: MenuItemDetail;
  titleTag: "h3" | "h4" | "h5";
  cart: CartLine[];
  readOnly: boolean;
  onSetQuantity?: (item: MenuItemDetail, quantity: number) => void;
  onCustomize?: (item: MenuItemDetail) => void;
};

function MenuItemRow({
  item,
  titleTag: TitleTag,
  cart,
  readOnly,
  onSetQuantity,
  onCustomize,
}: MenuItemRowProps) {
  const t = useTranslations("QrPage");
  const hasModifiers = item.modifierGroups.length > 0;
  const quantity = hasModifiers
    ? getItemTotalQuantity(cart, item.menuItemId)
    : getCartQuantity(cart, item.menuItemId);

  return (
    <li className={cn("py-4", !item.isAvailable && "opacity-55")}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2.5">
            <TitleTag className="min-w-0 break-words text-[0.95rem] font-medium text-foreground">
              {item.name}
            </TitleTag>
            <span
              aria-hidden
              className="min-w-4 flex-1 self-end border-b border-dotted border-border"
            />
            <span className="shrink-0 font-heading text-base font-bold text-foreground">
              {formatMoney(item.price, "CLP")}
            </span>
          </div>

          {item.description ? (
            <p className="mt-1 max-w-[34ch] break-words text-sm leading-6 text-muted-foreground">
              {item.description}
            </p>
          ) : null}

          <DietaryTagBadges tags={item.dietaryTags} className="mt-2" />
        </div>

        {item.imageUrl ? (
          <SafeImage
            src={item.imageUrl}
            alt=""
            width={64}
            height={64}
            className="size-16 shrink-0 rounded-xl object-cover"
          />
        ) : null}
      </div>

      <div className="mt-2.5 flex justify-end">
        {!item.isAvailable ? (
          <Badge variant="outline">{t("menu_unavailable")}</Badge>
        ) : readOnly ? null : hasModifiers ? (
          <div className="flex items-center gap-3">
            {quantity > 0 ? (
              <span className="text-xs text-muted-foreground">
                {t("menu_inCart", { count: quantity })}
              </span>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="min-h-11 pointer-fine:min-h-0 border-primary/40 text-primary hover:bg-primary/10 hover:text-primary"
              aria-label={t("menu_customize", { name: item.name })}
              onClick={() => onCustomize?.(item)}
            >
              <Plus data-icon="inline-start" />
              {t("menu_add")}
            </Button>
          </div>
        ) : quantity === 0 ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-h-11 pointer-fine:min-h-0 border-primary/40 text-primary hover:bg-primary/10 hover:text-primary"
            onClick={() => onSetQuantity?.(item, 1)}
          >
            <Plus data-icon="inline-start" />
            {t("menu_add")}
          </Button>
        ) : (
          <div className="flex items-center gap-2 rounded-full border border-primary/40 bg-primary/5 px-1 py-0.5">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              className="size-10 sm:size-7"
              aria-label={t("menu_removeOne", { name: item.name })}
              onClick={() => onSetQuantity?.(item, quantity - 1)}
            >
              <Minus />
            </Button>
            <span className="min-w-4 text-center text-sm font-semibold tabular-nums text-foreground">
              {quantity}
            </span>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              className="size-10 sm:size-7"
              aria-label={t("menu_addOne", { name: item.name })}
              disabled={quantity >= MAX_LINE_QUANTITY}
              onClick={() => onSetQuantity?.(item, quantity + 1)}
            >
              <Plus />
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}

type CategoryBlockProps = Omit<MenuItemRowProps, "item" | "titleTag"> & {
  node: CategoryNode<MenuCategoryDetail>;
  depth: number;
};

function CategoryBlock({ node, depth, ...rowProps }: CategoryBlockProps) {
  const Heading = HEADING_TAGS[depth] ?? "h4";
  const itemTag = ITEM_TAGS[depth] ?? "h5";

  return (
    <section
      id={categoryAnchorId(node.menuCategoryId)}
      data-category-id={node.menuCategoryId}
      className={cn("scroll-mt-16", depth > 0 && "mt-6")}
    >
      <div className="flex items-center gap-3">
        <Heading
          className={cn(
            "min-w-0 break-words",
            HEADING_CLASSES[depth] ?? HEADING_CLASSES[2]
          )}
        >
          {node.name}
        </Heading>
        <span
          aria-hidden
          className="h-px flex-1 bg-gradient-to-r from-primary/30 to-transparent"
        />
      </div>

      {node.items.length ? (
        <ul className="mt-1 divide-y divide-border/60">
          {node.items.map((item) => (
            <MenuItemRow
              key={item.menuItemId}
              item={item}
              titleTag={itemTag}
              {...rowProps}
            />
          ))}
        </ul>
      ) : null}

      {node.children.map((child) => (
        <CategoryBlock
          key={child.menuCategoryId}
          node={child}
          depth={depth + 1}
          {...rowProps}
        />
      ))}
    </section>
  );
}

export function MenuView({
  menu,
  cart = [],
  onSetQuantity,
  onCustomize,
  readOnly = false,
}: MenuViewProps) {
  const t = useTranslations("QrPage");
  const tDietary = useTranslations("DietaryTags");

  const baseCategories = useMemo(
    () => buildVisibleCategoryTree(menu.categories),
    [menu.categories]
  );
  const visibleItems = useMemo(
    () => flattenCategoryTree(baseCategories).flatMap((node) => node.items),
    [baseCategories]
  );
  const available = useMemo(
    () => availableDietaryFilters(visibleItems),
    [visibleItems]
  );
  const [selectedFilters, setSelectedFilters] = useState<DietaryFilterId[]>([]);
  const effective = useMemo(
    () => selectedFilters.filter((id) => available.includes(id)),
    [selectedFilters, available]
  );
  const dietaryCategories = useMemo(
    () =>
      buildVisibleCategoryTree(
        filterCategoriesByDietary(menu.categories, effective)
      ),
    [menu.categories, effective]
  );

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const resultsRef = useRef<HTMLDivElement>(null);

  const dietaryLabel = useMemo(
    () => (tag: string) =>
      (DIETARY_TAGS as readonly string[]).includes(tag)
        ? tDietary(tag as DietaryTag)
        : "",
    [tDietary]
  );

  const categories = useMemo(
    () => filterMenuCategories(dietaryCategories, deferredQuery, dietaryLabel),
    [dietaryCategories, deferredQuery, dietaryLabel]
  );

  const resultCount = useMemo(() => countMenuItems(categories), [categories]);
  const searching = deferredQuery.trim().length > 0;

  const [selectedCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const activeCategoryId = categories.some(
    (category) => category.menuCategoryId === selectedCategoryId
  )
    ? selectedCategoryId
    : (categories[0]?.menuCategoryId ?? null);

  useEffect(() => {
    const top = resultsRef.current?.getBoundingClientRect().top ?? 0;

    if (deferredQuery && top < 0) {
      resultsRef.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start",
      });
    }
  }, [deferredQuery]);

  useEffect(() => {
    if (categories.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveCategoryId(entry.target.getAttribute("data-category-id"));
          }
        }
      },
      { rootMargin: "-96px 0px -70% 0px" }
    );

    for (const category of categories) {
      const section = document.getElementById(
        categoryAnchorId(category.menuCategoryId)
      );

      if (section) {
        observer.observe(section);
      }
    }

    return () => observer.disconnect();
  }, [categories]);

  if (baseCategories.length === 0) {
    if ((menu.hiddenCategories?.length ?? 0) > 0) {
      return (
        <div className="px-5 py-10">
          <EmptyState
            icon={<CalendarClock aria-hidden="true" />}
            title={t("menu_emptyBySchedule_title")}
            description={t("menu_emptyBySchedule_description")}
          />
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <CookingPot className="size-6" />
        </div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          {t("menu_empty_title")}
        </h2>
        <p className="max-w-xs text-sm leading-6 text-muted-foreground">
          {t("menu_empty_description")}
        </p>
      </div>
    );
  }

  const scrollToCategory = (menuCategoryId: string) => {
    setActiveCategoryId(menuCategoryId);
    document
      .getElementById(categoryAnchorId(menuCategoryId))
      ?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
  };

  const onToggle = (id: DietaryFilterId) => {
    setSelectedFilters((prev) => {
      const base = prev.filter((candidate) => available.includes(candidate));
      return base.includes(id)
        ? base.filter((candidate) => candidate !== id)
        : [...base, id];
    });
    setActiveCategoryId(null);
  };

  const onClear = () => {
    setSelectedFilters([]);
    setActiveCategoryId(null);
  };

  const clearAll = () => {
    setQuery("");
    onClear();
  };

  const filterBar =
    available.length > 0 ? (
      <DietaryFilterBar
        filters={available}
        selected={effective}
        onToggle={onToggle}
        onClear={onClear}
        resultCount={resultCount}
        showDisclaimer={available.some(
          (id) => DIETARY_FILTERS.find((filter) => filter.id === id)?.mode === "exclude"
        )}
      />
    ) : null;

  return (
    <div>
      <MenuSearchField value={query} onChange={setQuery} />
      <p
        role="status"
        aria-live="polite"
        className={cn(searching && resultCount > 0 ? "px-5 pt-2 text-xs text-muted-foreground" : "sr-only")}
      >
        {searching ? t("menu_searchResults", { count: resultCount }) : ""}
      </p>
      {searching && resultCount > 0 && queryMatchesAllergen(deferredQuery, dietaryLabel) ? (
        <p className="px-5 pt-1 text-xs text-muted-foreground">{t("menu_searchNoSafety")}</p>
      ) : null}
      {filterBar}

      {categories.length === 0 ? (
        searching ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <SearchX aria-hidden className="size-6" />
            </div>
            <h2 className="font-heading text-xl font-bold text-foreground">
              {t("menu_searchEmpty_title", { query: deferredQuery.trim() })}
            </h2>
            <p className="max-w-xs text-sm leading-6 text-muted-foreground">
              {t("menu_searchEmpty_description")}
            </p>
            <Button type="button" variant="outline" className="min-h-11" onClick={clearAll}>
              {t("menu_searchEmpty_clear")}
            </Button>
          </div>
        ) : (
          <DietaryFilterEmpty onClear={onClear} />
        )
      ) : (
        <>
          <nav
            aria-label={t("tab_menu")}
            className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur"
          >
            <div className="flex gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categories.map((category) => (
                <button
                  key={category.menuCategoryId}
                  type="button"
                  onClick={() => scrollToCategory(category.menuCategoryId)}
                  aria-current={activeCategoryId === category.menuCategoryId ? "true" : undefined}
                  className={cn(
                    "min-h-11 max-w-[70vw] shrink-0 cursor-pointer truncate rounded-full border px-4 py-1.5 text-sm font-semibold tracking-wide whitespace-nowrap transition-colors",
                    activeCategoryId === category.menuCategoryId
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border/80 bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </nav>

          <div ref={resultsRef} className="scroll-mt-16 space-y-8 px-5 pt-6">
            {categories.map((category) => (
              <CategoryBlock
                key={category.menuCategoryId}
                node={category}
                depth={0}
                cart={cart}
                readOnly={readOnly}
                onSetQuantity={onSetQuantity}
                onCustomize={onCustomize}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
