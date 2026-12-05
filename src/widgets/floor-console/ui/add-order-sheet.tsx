"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CategoryHeading } from "@/shared/ui/category-heading";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Plus, Search, UtensilsCrossed, X } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { publishedMenuOptions } from "../model/published-menu";
import { localizeMenuDetail } from "@/shared/lib/localize-menu";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { useMenuAvailability } from "@/features/menu-availability/model/use-menu-availability";
import { ApiError } from "@/shared/api/http-client";
import { useIdempotencyAttempt } from "@/shared/lib/use-idempotency-attempt";
import { ordersApi } from "@/shared/api/orders-api";
import {
  getCartCount,
  getCartQuantity,
  getCartTotal,
  getItemTotalQuantity,
  getLineModifierSummary,
  getFirstMissingGroup,
  getLineUnitPrice,
  getSelectionUnitPrice,
  isModifierSelectionValid,
  toggleModifierOption as toggleModifierOptionInSelection,
  CART_LINE_NOTE_MAX_LENGTH,
  setCartLineNote,
  setCartQuantity,
  ORDER_MAX_LINES,
  ORDER_MAX_NOTES,
  ORDER_MAX_QUANTITY,
  type CartLine,
} from "@/shared/lib/cart";
import { formatMoney } from "@/shared/lib/format";
import {
  buildVisibleCategoryTree,
  flattenCategoryTree,
} from "@/shared/lib/menu-tree";
import type {
  MenuDetail,
  MenuItemDetail,
  ModifierGroup,
} from "@/shared/types/menu";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  NumberStepper,
  TextArea,
  TextInput,
} from "@/shared/ui/form-controls";
import {
  clearOrderDraft,
  readOrderDraft,
  writeOrderDraft,
} from "@/shared/lib/order-draft";
import { useHistoryOverlay } from "@/shared/lib/use-history-overlay";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { DietaryTagBadges } from "@/shared/ui/dietary-tag-badges";
import { ModifierGroupsPicker } from "@/shared/ui/modifier-groups-picker";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { getApiErrorCode } from "@/shared/lib/api-error-code";

const scrollIntoViewNearest = (element: HTMLElement | null) =>
  element?.scrollIntoView({ block: "nearest" });

function isSessionNotActiveError(error: unknown) {
  if (!(error instanceof ApiError) || error.status !== 400) {
    return false;
  }
  const code =
    typeof error.details === "object" && error.details !== null
      ? (error.details as { code?: unknown }).code
      : undefined;
  return code === "SESSION_NOT_ACTIVE" || /no est[aá] activa/i.test(error.message);
}

const AVAILABILITY_ROLES = ["ADMIN", "SUPERVISOR", "CASHIER", "KITCHEN", "BAR"];

type AddOrderSheetProps = {
  accessToken: string;
  branchId: string;
  tableSessionId: string;
  counterTicketNumber?: number;
  onClose: () => void;
};

function findPlainLine(lines: CartLine[], menuItemId: string) {
  return lines.find(
    (line) =>
      line.item.menuItemId === menuItemId &&
      line.selectedModifierOptionIds.length === 0,
  );
}

export function AddOrderSheet({
  accessToken,
  branchId,
  tableSessionId,
  counterTicketNumber,
  onClose,
}: AddOrderSheetProps) {
  const t = useTranslations("FloorConsole");
  const format = useFormatter();
  const queryClient = useQueryClient();
  const tc = useTranslations("ConfirmActions.floor.floor-add-order-dismiss");
  const { confirm, dialog } = useConfirm();
  const confirmingRef = useRef(false);
  const submittingRef = useRef(false);
  const popupRef = useRef<HTMLDivElement>(null);

  const [initialDraft] = useState(() => readOrderDraft(tableSessionId));
  const [cart, setCart] = useState<CartLine[]>(() => initialDraft?.cart ?? []);
  const [notes, setNotes] = useState(() => initialDraft?.notes ?? "");
  const [notesOpen, setNotesOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [modifierPickerItemId, setModifierPickerItemId] = useState<
    string | null
  >(null);
  const [pendingSelection, setPendingSelection] = useState<string[]>([]);

  const session = useAdminSession();
  const canManageAvailability = Boolean(
    session.user?.branchRoles.some(
      (branchRole) =>
        branchRole.branchId === branchId &&
        AVAILABILITY_ROLES.includes(branchRole.role),
    ),
  );
  const availability = useMenuAvailability(accessToken);

  const locale = useLocale();
  const selectLocalized = useCallback(
    (menu: MenuDetail | null) =>
      menu ? localizeMenuDetail(menu, locale) : menu,
    [locale],
  );
  const menuQuery = useQuery({
    ...publishedMenuOptions(accessToken, branchId),
    select: selectLocalized,
  });

  const publishedMenuId = menuQuery.data?.menuId;

  const scheduleHiddenLabel = useMemo(() => {
    const data = menuQuery.data;
    const hidden = data?.scheduleHidden ?? [];

    if (!data || hidden.length === 0) {
      return null;
    }

    const items = hidden
      .map((category) => {
        const date = category.nextAvailableAt
          ? new Date(category.nextAvailableAt)
          : null;

        if (!date || Number.isNaN(date.getTime())) {
          return category.name;
        }

        return t("addOrderHiddenByScheduleItem", {
          name: category.name,
          when: format.dateTime(date, {
            timeZone: data.timeZone,
            weekday: "short",
            hour: "2-digit",
            minute: "2-digit",
          }),
        });
      })
      .join(", ");

    return t("addOrderHiddenBySchedule", { items });
  }, [menuQuery.data, format, t]);

  const [prunedMenu, setPrunedMenu] = useState<typeof menuQuery.data>();
  const [pruneCount, setPruneCount] = useState(0);

  if (menuQuery.data && menuQuery.data !== prunedMenu) {
    setPrunedMenu(menuQuery.data);

    if (menuQuery.data.hasSchedule === true) {
      const knownItemIds = new Set(
        menuQuery.data.categories.flatMap((category) =>
          category.items.map((item) => item.menuItemId),
        ),
      );

      if (cart.some((line) => !knownItemIds.has(line.item.menuItemId))) {
        setCart(cart.filter((line) => knownItemIds.has(line.item.menuItemId)));
        setPruneCount((count) => count + 1);
      }
    }
  }

  useEffect(() => {
    if (pruneCount > 0) {
      toast.info(t("addOrderItemOutOfScheduleRemoved"), {
        id: "add-order-out-of-schedule-removed",
      });
    }
  }, [pruneCount, t]);

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const categories = useMemo(() => {
    const allCategories = menuQuery.data?.categories ?? [];
    const searched = normalizedSearch
      ? allCategories.map((category) => ({
          ...category,
          items: category.items.filter((item) =>
            item.name.toLowerCase().includes(normalizedSearch),
          ),
        }))
      : allCategories;

    return flattenCategoryTree(buildVisibleCategoryTree(searched));
  }, [menuQuery.data, normalizedSearch]);

  const handleSetQuantity = (item: MenuItemDetail, quantity: number) => {
    setCart((lines) =>
      setCartQuantity(
        lines,
        item,
        quantity,
        [],
        findPlainLine(lines, item.menuItemId)?.note,
      ),
    );
  };

  const openModifierPicker = (item: MenuItemDetail) => {
    setModifierPickerItemId(item.menuItemId);
    setPendingSelection([]);
  };

  const closeModifierPicker = () => {
    setModifierPickerItemId(null);
    setPendingSelection([]);
  };

  const toggleModifierOption = (group: ModifierGroup, optionId: string) => {
    setPendingSelection((current) =>
      toggleModifierOptionInSelection(group, current, optionId),
    );
  };

  const confirmModifierSelection = (item: MenuItemDetail) => {
    const existingQuantity = getCartQuantity(
      cart,
      item.menuItemId,
      pendingSelection,
    );
    setCart((lines) =>
      setCartQuantity(lines, item, existingQuantity + 1, pendingSelection),
    );
    closeModifierPicker();
  };

  const removeCartLine = (line: CartLine) => {
    setCart((lines) =>
      setCartQuantity(
        lines,
        line.item,
        0,
        line.selectedModifierOptionIds,
        line.note,
      ),
    );
  };

  useEffect(() => {
    writeOrderDraft(tableSessionId, { cart, notes });
  }, [tableSessionId, cart, notes]);

  useHistoryOverlay(true, onClose);

  const cartCount = getCartCount(cart);
  const cartTotal = getCartTotal(cart);
  const linesFull = cart.length >= ORDER_MAX_LINES;

  const handleDismiss = async () => {
    if (createOrderMutation.isPending || confirmingRef.current) {
      return;
    }
    if (cartCount === 0 && !notes.trim()) {
      onClose();
      return;
    }
    confirmingRef.current = true;
    const ok = await confirm({
      title: tc("title"),
      description: tc("description"),
      impact: tc("impact", { count: cartCount }),
      confirmLabel: tc("confirm"),
      tone: "warning",
    });
    confirmingRef.current = false;
    if (ok) {
      clearOrderDraft(tableSessionId);
      onClose();
    }
  };

  const getIdempotencyKey = useIdempotencyAttempt();

  const createOrderMutation = useMutation({
    mutationFn: () => {
      const payload = {
        tableSessionId,
        items: cart.map((line) => ({
          menuItemId: line.item.menuItemId,
          quantity: line.quantity,
          ...(line.selectedModifierOptionIds.length
            ? { modifierOptionIds: line.selectedModifierOptionIds }
            : {}),
          ...(line.note?.trim() ? { notes: line.note.trim() } : {}),
        })),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      };

      return ordersApi.createWaiterOrder(
        accessToken,
        payload,
        getIdempotencyKey(payload)
      );
    },
    onSettled: () => {
      submittingRef.current = false;
    },
    onSuccess: () => {
      getIdempotencyKey.reset();
      clearOrderDraft(tableSessionId);
      toast.success(t("addOrderSuccess"));
      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["billing", "current-bill", tableSessionId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["orders", "session", tableSessionId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["floor", "counter-sessions"],
        }),
        queryClient.invalidateQueries({ queryKey: ["billing", "open-bills"] }),
        queryClient.invalidateQueries({
          queryKey: ["orders", "branch-ready-summary"],
        }),
      ]);
      onClose();
    },
    onError: (error) => {
      if (isSessionNotActiveError(error)) {
        getIdempotencyKey.reset();
        toast.error(t("addOrderSessionClosed"));
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: ["floor", "tables"] }),
          queryClient.invalidateQueries({ queryKey: ["floor", "current-session"] }),
          queryClient.invalidateQueries({ queryKey: ["floor", "counter-sessions"] }),
          queryClient.invalidateQueries({ queryKey: ["billing"] }),
          queryClient.invalidateQueries({ queryKey: ["orders", "session"] }),
        ]);
        onClose();
        return;
      }

      if (error instanceof ApiError && (error.status === 0 || error.status >= 500)) {
        void queryClient.invalidateQueries({ queryKey: ["orders", "session"] });
        void queryClient.invalidateQueries({
          queryKey: ["billing", "current-bill"],
        });
        toast.error(t("addOrderUncertain"));

        return;
      }

      getIdempotencyKey.reset();

      if (getApiErrorCode(error) === "ITEM_OUT_OF_SCHEDULE") {
        void queryClient.invalidateQueries({
          queryKey: ["orders", "published-menu"],
        });
      }

      toast.error(apiErrorMessage(error, t("addOrderError")));
    },
  });

  const isMenuLoading = menuQuery.isPending;
  const hasMenuError = menuQuery.isError;

  const submitButton = (
    <Button
      type="button"
      size="lg"
      disabled={createOrderMutation.isPending || cartCount === 0}
      onClick={() => {
        if (submittingRef.current) {
          return;
        }
        submittingRef.current = true;
        createOrderMutation.mutate();
      }}
    >
      {createOrderMutation.isPending ? <Spinner /> : null}
      {createOrderMutation.isPending
        ? t("addOrderSubmitting")
        : t("addOrderSubmit")}
    </Button>
  );

  return (
    <>
    <Dialog open onOpenChange={(open) => !open && void handleDismiss()}>
      <DialogContent
        ref={popupRef}
        initialFocus={popupRef}
        className="flex max-h-[100dvh] w-full max-w-5xl flex-col gap-3 overflow-hidden p-4 sm:max-h-[94dvh] sm:w-[calc(100%-1.5rem)] sm:gap-5 sm:p-6"
      >
        <DialogHeader className="shrink-0 pr-10">
          <DialogTitle>
            {counterTicketNumber === undefined
              ? t("addOrderTitle")
              : t("addOrderCounterTitle", { ticket: counterTicketNumber })}
          </DialogTitle>
          <DialogDescription className="hidden sm:block">
            {counterTicketNumber === undefined
              ? t("addOrderDescription")
              : t("addOrderCounterDescription")}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3">
            {!isMenuLoading && !hasMenuError && publishedMenuId ? (
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <TextInput
                  type="search"
                  placeholder={t("addOrderSearchPlaceholder")}
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="pl-10"
                />
              </div>
            ) : null}

            {scheduleHiddenLabel ? (
              <FieldHint>{scheduleHiddenLabel}</FieldHint>
            ) : null}

            {linesFull ? (
              <p className="text-xs text-muted-foreground">
                {t("addOrderLinesLimit", { count: ORDER_MAX_LINES })}
              </p>
            ) : null}

            <div className="rounded-2xl lg:max-h-[62vh] lg:overflow-y-auto border border-border/60 bg-background/40 p-3">
              {isMenuLoading ? (
                <div className="space-y-3 p-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </div>
              ) : hasMenuError ? (
                <p className="p-3 text-sm text-destructive">
                  {t("addOrderMenuError")}
                </p>
              ) : !publishedMenuId ? (
                <div className="flex flex-col items-center gap-2 p-8 text-center">
                  <UtensilsCrossed className="size-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    {t("addOrderMenuEmpty")}
                  </p>
                </div>
              ) : categories.length === 0 ? (
                <div className="flex flex-col items-center gap-2 p-8 text-center">
                  <Search className="size-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    {t("addOrderSearchEmpty")}
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {categories.map((category) => (
                    <div key={category.menuCategoryId}>
                      <CategoryHeading
                        depth={category.depth}
                        className={cn(
                          "px-1 text-sm font-semibold tracking-wide text-muted-foreground",
                          category.depth === 0 && "uppercase",
                        )}
                        style={{ paddingLeft: category.depth * 14 + 4 }}
                      >
                        {category.name}
                      </CategoryHeading>
                      <ul
                        className="mt-1 divide-y divide-border/50"
                        style={{ marginLeft: category.depth * 14 }}
                      >
                        {category.items.map((item) => {
                          const hasModifiers = item.modifierGroups.length > 0;
                          const quantity = hasModifiers
                            ? getItemTotalQuantity(cart, item.menuItemId)
                            : (findPlainLine(cart, item.menuItemId)?.quantity ??
                              0);
                          const isPickerOpen =
                            modifierPickerItemId === item.menuItemId;
                          const canConfirm =
                            !hasModifiers ||
                            isModifierSelectionValid(item, pendingSelection);
                          const firstMissing = canConfirm
                            ? null
                            : getFirstMissingGroup(
                                item.modifierGroups,
                                pendingSelection,
                              );

                          return (
                            <li
                              key={item.menuItemId}
                              className={cn(
                                "px-1 py-2.5",
                                !item.isAvailable && "opacity-50",
                              )}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-medium text-foreground">
                                    {item.name}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {formatMoney(item.price, "CLP")}
                                    {quantity > 0
                                      ? ` · ${t("addOrderItemInCart", { count: quantity })}`
                                      : ""}
                                  </p>
                                  <DietaryTagBadges tags={item.dietaryTags} className="mt-1" />
                                </div>

                                {item.isAvailable && canManageAvailability ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="min-h-11 shrink-0 rounded-full text-muted-foreground sm:min-h-8"
                                    disabled={availability.pendingIds.has(
                                      item.menuItemId,
                                    )}
                                    onClick={() =>
                                      void availability.toggleItem(
                                        item.menuItemId,
                                        item.name,
                                        false,
                                      )
                                    }
                                  >
                                    {availability.pendingIds.has(
                                      item.menuItemId,
                                    ) ? (
                                      <Spinner />
                                    ) : null}
                                    {t("addOrderItemSoldOutAction")}
                                  </Button>
                                ) : null}

                                {!item.isAvailable ? (
                                  <div className="flex shrink-0 items-center gap-2">
                                    <Badge variant="outline">
                                      {t("addOrderItemSoldOut")}
                                    </Badge>
                                    {canManageAvailability ? (
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="min-h-11 rounded-full sm:min-h-8"
                                        disabled={availability.pendingIds.has(
                                          item.menuItemId,
                                        )}
                                        onClick={() =>
                                          void availability.toggleItem(
                                            item.menuItemId,
                                            item.name,
                                            true,
                                          )
                                        }
                                      >
                                        {availability.pendingIds.has(
                                          item.menuItemId,
                                        ) ? (
                                          <Spinner />
                                        ) : null}
                                        {t("addOrderItemRestock")}
                                      </Button>
                                    ) : null}
                                  </div>
                                ) : hasModifiers ? (
                                  <Button
                                    type="button"
                                    size="icon-sm"
                                    variant="outline"
                                    className="size-11 pointer-fine:size-8"
                                    aria-label={item.name}
                                    disabled={
                                      linesFull &&
                                      !isPickerOpen &&
                                      quantity === 0
                                    }
                                    onClick={() =>
                                      isPickerOpen
                                        ? closeModifierPicker()
                                        : openModifierPicker(item)
                                    }
                                  >
                                    <Plus />
                                  </Button>
                                ) : quantity === 0 ? (
                                  <Button
                                    type="button"
                                    size="icon-sm"
                                    variant="outline"
                                    className="size-11 pointer-fine:size-8"
                                    aria-label={item.name}
                                    disabled={linesFull}
                                    onClick={() => handleSetQuantity(item, 1)}
                                  >
                                    <Plus />
                                  </Button>
                                ) : (
                                  <NumberStepper
                                    value={quantity}
                                    onChange={(next) =>
                                      handleSetQuantity(item, next)
                                    }
                                    min={0}
                                    max={ORDER_MAX_QUANTITY}
                                  />
                                )}
                              </div>

                              {isPickerOpen ? (
                                <div
                                  ref={scrollIntoViewNearest}
                                  className="mt-3 space-y-3 rounded-2xl border border-primary/25 bg-primary/5 p-3.5"
                                >
                                  <ModifierGroupsPicker
                                    item={item}
                                    selectedIds={pendingSelection}
                                    missingLabel={t("addOrderModifierMissing")}
                                    onToggle={(group, optionId) =>
                                      toggleModifierOption(group, optionId)
                                    }
                                  />

                                  <div className="flex justify-end gap-2">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      className="min-h-11 pointer-fine:min-h-0"
                                      onClick={closeModifierPicker}
                                    >
                                      {t("addOrderCancel")}
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      className="min-h-11 pointer-fine:min-h-0"
                                      disabled={
                                        !canConfirm ||
                                        (linesFull &&
                                          getCartQuantity(
                                            cart,
                                            item.menuItemId,
                                            pendingSelection,
                                          ) === 0)
                                      }
                                      onClick={() =>
                                        confirmModifierSelection(item)
                                      }
                                    >
                                      <Plus className="size-3.5" />
                                      {firstMissing
                                        ? t("addOrderModifierPending", {
                                            group: firstMissing.name,
                                          })
                                        : t("addOrderModifierConfirm", {
                                            price: formatMoney(
                                              getSelectionUnitPrice(
                                                item,
                                                pendingSelection,
                                              ),
                                              "CLP",
                                            ),
                                          })}
                                    </Button>
                                  </div>
                                </div>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4">
            {notesOpen || notes ? null : (
              <Button
                type="button"
                variant="outline"
                className="min-h-11 justify-start rounded-full lg:hidden"
                onClick={() => setNotesOpen(true)}
              >
                <Plus className="size-4" />
                {t("addOrderAddNote")}
              </Button>
            )}
            <FieldGroup className={cn(!notesOpen && !notes && "hidden lg:block")}>
              <FieldLabel htmlFor="add-order-notes">
                {t("addOrderNotesLabel")}
              </FieldLabel>
              <TextArea
                id="add-order-notes"
                rows={2}
                maxLength={ORDER_MAX_NOTES}
                placeholder={t("addOrderNotesPlaceholder")}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </FieldGroup>

            <div className="min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-card/70 p-4">
              {cartCount === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("addOrderCartEmpty")}
                </p>
              ) : (
                <div className="min-w-0 space-y-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {t("addOrderCartTitle")}
                  </p>

                  <ul className="space-y-1.5">
                    {cart.map((line, index) => {
                      const modifierSummary = getLineModifierSummary(line);

                      return (
                        <li
                          key={`${line.item.menuItemId}-${line.selectedModifierOptionIds.join(",")}-${index}`}
                          className="min-w-0 space-y-1.5 text-sm"
                        >
                          <div className="flex min-w-0 items-center justify-between gap-2">
                            <span className="min-w-0 break-words">
                              <span className="font-semibold tabular-nums">
                                {line.quantity}×
                              </span>{" "}
                              {line.item.name}
                              {modifierSummary ? (
                                <span className="text-xs text-muted-foreground">
                                  {" "}
                                  ({modifierSummary})
                                </span>
                              ) : null}
                            </span>
                            <span className="flex shrink-0 items-center gap-2">
                              {formatMoney(
                                getLineUnitPrice(line) * line.quantity,
                                "CLP",
                              )}
                              <button
                                type="button"
                                aria-label={t("addOrderRemoveLine")}
                                onClick={() => removeCartLine(line)}
                                className="-m-3.5 flex size-11 cursor-pointer items-center justify-center text-muted-foreground hover:text-destructive pointer-fine:m-0 pointer-fine:size-auto"
                              >
                                <X className="size-3.5" />
                              </button>
                            </span>
                          </div>
                          <TextInput
                            value={line.note ?? ""}
                            maxLength={CART_LINE_NOTE_MAX_LENGTH}
                            placeholder={t("addOrderLineNotePlaceholder")}
                            aria-label={t("addOrderLineNoteLabel", {
                              name: line.item.name,
                            })}
                            onChange={(event) =>
                              setCart((lines) =>
                                setCartLineNote(lines, line, event.target.value),
                              )
                            }
                            className="h-10 text-xs"
                          />
                        </li>
                      );
                    })}
                  </ul>

                  <div className="flex items-center justify-between border-t border-border/60 pt-3">
                    <p className="text-sm text-foreground">
                      {t("addOrderTotal")}: {formatMoney(cartTotal, "CLP")}
                    </p>
                    <span className="hidden lg:inline-flex">{submitButton}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        </div>
        {cartCount > 0 ? (
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border/60 pt-3 lg:hidden">
            <p className="min-w-0 text-sm text-foreground">
              <span className="text-muted-foreground">
                {t("addOrderItemsCount", { count: cartCount })}
              </span>
              <br />
              <span className="font-semibold tabular-nums">
                {t("addOrderTotal")}: {formatMoney(cartTotal, "CLP")}
              </span>
            </p>
            {submitButton}
          </div>
        ) : null}
        {dialog}
      </DialogContent>
    </Dialog>
    </>
  );
}
