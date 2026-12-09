"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, QrCode, SearchX, WifiOff } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ApiError } from "@/shared/api/http-client";
import { qrApi } from "@/shared/api/qr-api";
import { Link } from "@/i18n/navigation";
import { helpHref } from "@/features/help/model/help-url";
import { formatMoney } from "@/shared/lib/format";
import { isTransientApiError } from "@/shared/lib/transient-api-error";
import type { MenuItemDetail } from "@/shared/types/menu";
import type { QrOrderResponse } from "@/shared/types/order";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { useScheduleWhenLabel } from "../lib/use-schedule-when-label";
import {
  CART_LINE_MAX_QUANTITY,
  getCartCount,
  getCartQuantity,
  getCartTotal,
  loadStoredCart,
  reconcileCart,
  saveStoredCart,
  setCartQuantity,
  type CartLine,
  type CartReconciliation,
} from "@/shared/lib/cart";
import {
  forgetLastBillId,
  readLastBillId,
  rememberLastBillId,
} from "../lib/last-bill";
import { AssistanceActions } from "./assistance-actions";
import { BillPaySheet } from "./bill-pay-sheet";
import { OnlineStatusBanner } from "@/shared/ui/online-status-banner";
import { CartSheet } from "./cart-sheet";
import { OrdersList } from "./orders-list";
import { ModifierSheet } from "./modifier-sheet";
import { MenuView } from "./menu-view";
import { PaymentSheet } from "./payment-sheet";
import { StatusBanner } from "./status-banner";
import type { BillSplitSheetView } from "./bill-split-sheet";

const BillSplitSheet = dynamic(
  () => import("./bill-split-sheet").then((module) => module.BillSplitSheet),
  { ssr: false }
);

const ORDERS_REFETCH_INTERVAL = 10_000;
const BILL_REFETCH_INTERVAL = 10_000;
const MENU_REFETCH_INTERVAL = 5 * 60_000;
const SCHEDULE_MENU_REFETCH_INTERVAL = 60_000;

type QrExperienceProps = {
  qrToken?: string;
};

function StatusScreen({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-dvh items-center justify-center px-6 text-foreground">
      <div className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
          {icon}
        </div>
        <h1 className="font-heading text-2xl font-bold">{title}</h1>
        <p className="text-sm leading-6 text-muted-foreground">{description}</p>
        {action}
      </div>
    </main>
  );
}

export function MenuSkeleton() {
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto min-h-dvh w-full max-w-md px-5 pt-6 text-foreground">
      <div className="flex items-center justify-between">
        <Skeleton className="h-10 w-40 rounded-full" />
        <Skeleton className="size-8 rounded-full" />
      </div>
      <Skeleton className="mt-6 h-4 w-24" />
      <Skeleton className="mt-3 h-9 w-56" />
      <Skeleton className="mt-3 h-4 w-64" />
      <div className="mt-6 flex gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-8 w-24 rounded-full" />
        ))}
      </div>
      <div className="mt-8 space-y-6">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="space-y-2">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-5 w-16" />
            </div>
            <Skeleton className="h-4 w-full max-w-[16rem]" />
          </div>
        ))}
      </div>
    </main>
  );
}

export function QrExperience({ qrToken }: QrExperienceProps) {
  const t = useTranslations("QrPage");
  const locale = useLocale();
  const queryClient = useQueryClient();

  const [cart, setCart] = useState<CartLine[]>(
    () => (qrToken ? loadStoredCart(qrToken).lines : [])
  );
  const [notes, setNotes] = useState(
    () => (qrToken ? loadStoredCart(qrToken).notes : "")
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [modifierItem, setModifierItem] = useState<MenuItemDetail | null>(null);
  const [payingOrder, setPayingOrder] = useState<QrOrderResponse | null>(null);
  const [billSheetOpen, setBillSheetOpen] = useState(false);
  const [splitSheet, setSplitSheet] = useState<BillSplitSheetView | null>(null);

  const menuQuery = useQuery({
    queryKey: ["qr-menu", qrToken, locale],
    queryFn: () => qrApi.getMenu(qrToken as string, locale),
    enabled: Boolean(qrToken),
    refetchOnWindowFocus: true,
    refetchInterval: (query) =>
      query.state.data?.hasSchedule
        ? SCHEDULE_MENU_REFETCH_INTERVAL
        : MENU_REFETCH_INTERVAL,
    retry: (failureCount, error) =>
      error instanceof ApiError && error.status === 404
        ? false
        : failureCount < 1,
  });

  const menuData = menuQuery.data;
  const scheduleWhenLabel = useScheduleWhenLabel(menuData?.timeZone);
  const closedWhen =
    menuData?.orderingClosedReason === "OUTSIDE_HOURS" && menuData.nextOpenAt
      ? scheduleWhenLabel(menuData.nextOpenAt)
      : "";
  const closedNotice =
    menuData?.orderingClosedReason === "OUTSIDE_HOURS"
      ? closedWhen
        ? t("order_closedHoursNotice", { when: closedWhen })
        : t("order_closedHoursNoticeNoDate")
      : t("order_disabledNotice");
  const closedNow = menuData?.qrOrderingEnabled === false;
  const documentTitle = menuData?.restaurantName
    ? menuData.table
      ? `${menuData.restaurantName} - ${t("header_table", { code: menuData.table.code })}`
      : menuData.restaurantName
    : null;

  useEffect(() => {
    if (documentTitle) {
      document.title = documentTitle;
    }
  }, [documentTitle]);

  useEffect(() => {
    if (qrToken) {
      saveStoredCart(qrToken, { lines: cart, notes });
    }
  }, [qrToken, cart, notes]);

  const [reconciledMenu, setReconciledMenu] = useState(menuData);
  const [cartNotice, setCartNotice] = useState<CartReconciliation | null>(null);
  const [closedCartNotice, setClosedCartNotice] = useState<{
    message: string;
  } | null>(null);

  if (menuData && menuData !== reconciledMenu) {
    setReconciledMenu(menuData);

    if (closedNow && cartOpen) {
      setCartOpen(false);
      setClosedCartNotice({ message: closedNotice });
    }

    const result = reconcileCart(cart, menuData);

    if (result.changed) {
      setCart(result.lines);
      setCartNotice(result);
    }
  }

  useEffect(() => {
    if (!cartNotice) {
      return;
    }

    if (cartNotice.removedNames.length > 0) {
      toast.warning(
        t("cart_removedUnavailable", {
          names: cartNotice.removedNames.join(", "),
        })
      );
    } else if (cartNotice.priceChanged) {
      toast.info(t("cart_pricesChanged"));
    }
  }, [cartNotice, t]);

  useEffect(() => {
    if (closedCartNotice) {
      toast.warning(closedCartNotice.message);
    }
  }, [closedCartNotice]);

  const ordersQuery = useQuery({
    queryKey: ["qr-orders", qrToken],
    queryFn: () => qrApi.listOrders(qrToken as string),
    enabled: Boolean(qrToken),
    refetchInterval: ORDERS_REFETCH_INTERVAL,
  });

  const billQuery = useQuery({
    queryKey: ["qr-bill", qrToken],
    queryFn: () => qrApi.getBill(qrToken as string),
    enabled: Boolean(qrToken),
    refetchInterval: BILL_REFETCH_INTERVAL,
  });

  const liveBillId = billQuery.data?.billId ?? null;
  useEffect(() => {
    if (qrToken && liveBillId) {
      rememberLastBillId(qrToken, liveBillId);
    }
  }, [qrToken, liveBillId]);

  const receiptBillId =
    liveBillId ?? (qrToken ? readLastBillId(qrToken) : null);
  const receiptQuery = useQuery({
    queryKey: ["qr-receipt", qrToken, receiptBillId],
    queryFn: async () => {
      try {
        return await qrApi.getReceipt(
          qrToken as string,
          receiptBillId as string
        );
      } catch (error) {
        if (!liveBillId && error instanceof ApiError && error.status === 404) {
          forgetLastBillId(qrToken as string);
        }
        throw error;
      }
    },
    enabled:
      Boolean(qrToken) &&
      Boolean(receiptBillId) &&
      menuQuery.isSuccess &&
      billQuery.isSuccess &&
      (billQuery.data?.status ?? "PAID") === "PAID",
    retry: false,
  });

  if (!qrToken) {
    return (
      <StatusScreen
        icon={<QrCode className="size-7" />}
        title={t("noTable_title")}
        description={t("noTable_description")}
      />
    );
  }

  if (menuQuery.isPending) {
    return <MenuSkeleton />;
  }

  if (!menuData) {
    const isNetworkError = isTransientApiError(menuQuery.error);

    return (
      <StatusScreen
        icon={
          isNetworkError ? (
            <WifiOff className="size-7" />
          ) : (
            <SearchX className="size-7" />
          )
        }
        title={isNetworkError ? t("network_title") : t("error_title")}
        description={
          isNetworkError ? t("network_description") : t("error_description")
        }
        action={
          <Button
            type="button"
            variant="outline"
            className="mt-2"
            onClick={() => menuQuery.refetch()}
          >
            {t("error_retry")}
          </Button>
        }
      />
    );
  }

  const menu = menuData;
  const orderingDisabled = menu.qrOrderingEnabled === false;
  const hiddenCategories = menu.hiddenCategories ?? [];
  const cartCount = getCartCount(cart);
  const cartTotal = getCartTotal(cart);
  const showCartBar =
    cartCount > 0 && !orderingDisabled && !cartOpen && !payingOrder && !billSheetOpen && !splitSheet;
  const splitRemaining = billQuery.data ? Number(billQuery.data.remainingAmount) : 0;
  const splitSheetVisible = splitSheet !== null && splitRemaining > 0;

  if (splitSheet !== null && billQuery.isSuccess && splitRemaining <= 0) {
    setSplitSheet(null);
  }

  const handleOpenSplit = (mode: "equal" | "items" | "active") => {
    setBillSheetOpen(false);
    setSplitSheet(mode === "active" ? "active" : mode === "items" ? "create-items" : "create-equal");
  };
  const livePayingOrder = payingOrder
    ? (ordersQuery.data?.find(
        (candidate) => candidate.orderId === payingOrder.orderId
      ) ?? payingOrder)
    : null;

  const handleSetQuantity = (
    item: MenuItemDetail,
    quantity: number,
    selectedModifierOptionIds: string[] = [],
    note = ""
  ) => {
    setCart((lines) =>
      setCartQuantity(lines, item, quantity, selectedModifierOptionIds, note)
    );
  };

  const handleConfirmModifiers = (
    item: MenuItemDetail,
    selectedModifierOptionIds: string[],
    quantity: number,
    note: string
  ) => {
    setCart((lines) =>
      setCartQuantity(
        lines,
        item,
        Math.min(
          CART_LINE_MAX_QUANTITY,
          getCartQuantity(lines, item.menuItemId, selectedModifierOptionIds, note) +
            quantity
        ),
        selectedModifierOptionIds,
        note
      )
    );
    setModifierItem(null);
  };

  const handleStaleMenu = (message?: string) => {
    toast.warning(message ?? t("cart_menuChanged"));
    void queryClient.invalidateQueries({ queryKey: ["qr-menu", qrToken] });
  };

  const handleOrderCreated = (order: QrOrderResponse) => {
    setCart([]);
    setNotes("");
    setCartOpen(false);
    queryClient.invalidateQueries({ queryKey: ["qr-orders", qrToken] });

    if (order.status === "AWAITING_PAYMENT") {
      setPayingOrder(order);
      return;
    }

    toast.success(t("order_createdToast"));
  };

  const handlePaid = () => {
    setPayingOrder(null);
    queryClient.invalidateQueries({ queryKey: ["qr-receipt", qrToken] });
    queryClient.invalidateQueries({ queryKey: ["qr-orders", qrToken] });
    queryClient.invalidateQueries({ queryKey: ["qr-bill", qrToken] });
  };

  const handleBillPaid = () => {
    setBillSheetOpen(false);
    queryClient.invalidateQueries({ queryKey: ["qr-split", qrToken] });
    queryClient.invalidateQueries({ queryKey: ["qr-receipt", qrToken] });
    queryClient.invalidateQueries({ queryKey: ["qr-orders", qrToken] });
    queryClient.invalidateQueries({ queryKey: ["qr-bill", qrToken] });
  };

  return (
    <div className="min-h-dvh text-foreground">
      <OnlineStatusBanner className="sticky top-0 z-30" />
      <div
        className={cn(
          "mx-auto flex min-h-dvh w-full max-w-md flex-col",
          showCartBar && "pb-28"
        )}
      >
        <header className="px-5 pt-5">
          <div className="flex items-center justify-between gap-3">
            <LocaleSwitcher />
            <ThemeToggle />
          </div>

          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.24em] text-primary">
            {menu.table
              ? t("header_table", { code: menu.table.code })
              : t("header_eyebrow")}
          </p>
          <h1 className="mt-2 break-words font-heading text-3xl font-bold leading-tight">
            {menu.restaurantName ?? menu.name}
          </h1>
          {menu.branchName ? (
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              {menu.branchName}
            </p>
          ) : null}
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {t("header_welcome")}
          </p>

          <StatusBanner
            orders={ordersQuery.data}
            bill={billQuery.data}
            onPayOrder={(order) => setPayingOrder(order)}
            onOpenBill={() => setBillSheetOpen(true)}
            onOpenSplit={handleOpenSplit}
          />
          <OrdersList qrToken={qrToken} orders={ordersQuery.data} />
          <AssistanceActions qrToken={qrToken} />

          {receiptQuery.isSuccess && receiptBillId ? (
            <Link
              href={`/qr/receipt?table=${encodeURIComponent(qrToken)}&bill=${encodeURIComponent(receiptBillId)}`}
              className="mt-3 flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card px-4 py-3 text-sm font-medium transition-colors hover:bg-muted"
            >
              <span className="flex items-center gap-2.5">
                <FileText className="size-5 shrink-0 text-primary" />
                {t("receipt_link")}
              </span>
              <span className="text-xs font-semibold text-primary">
                {t("receipt_linkCta")}
              </span>
            </Link>
          ) : null}
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 pb-10 pt-2">
          {orderingDisabled ? (
            <p className="mx-4 mb-3 rounded-xl border border-border/70 bg-card px-4 py-3 text-sm text-muted-foreground">
              {closedNotice}
            </p>
          ) : null}
          {hiddenCategories.length > 0 ? (
            <section
              aria-labelledby="qr-hidden-by-schedule-title"
              className="mx-4 mb-3 rounded-xl border border-border/70 bg-card px-4 py-3"
            >
              <h2
                id="qr-hidden-by-schedule-title"
                className="text-sm font-semibold text-foreground"
              >
                {t("menu_hiddenByScheduleTitle")}
              </h2>
              <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                {hiddenCategories.map((category) => {
                  const when = category.nextAvailableAt
                    ? scheduleWhenLabel(category.nextAvailableAt)
                    : "";

                  return (
                    <li key={category.menuCategoryId} className="break-words">
                      {when
                        ? t("menu_hiddenByScheduleItem", {
                            name: category.name,
                            when,
                          })
                        : t("menu_hiddenByScheduleItemNoDate", {
                            name: category.name,
                          })}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
          <MenuView
            readOnly={orderingDisabled}
            menu={menu}
            cart={cart}
            onSetQuantity={handleSetQuantity}
            onCustomize={setModifierItem}
          />
        </main>
        <footer className="px-5 pb-6 text-center">
          <Link
            href={helpHref({
              audience: "diner",
              back: `/qr?table=${encodeURIComponent(qrToken)}`,
            })}
            className="inline-flex min-h-11 items-center text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {t("helpLink")}
          </Link>
        </footer>
      </div>

      {showCartBar ? (
        <div className="fixed inset-x-0 bottom-0 z-40 pb-[max(1rem,var(--safe-bottom))]">
          <div className="mx-auto w-full max-w-md px-4">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-card/95 p-3 pl-4 shadow-xl shadow-primary/10 backdrop-blur">
              <div>
                <p className="text-xs text-muted-foreground">
                  {t("cart_itemCount", { count: cartCount })}
                </p>
                <p className="font-heading text-lg font-bold text-foreground">
                  {formatMoney(cartTotal, "CLP")}
                </p>
              </div>
              <Button
                type="button"
                size="lg"
                className="px-8"
                onClick={() => setCartOpen(true)}
              >
                {t("cartBar_cta")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {modifierItem ? (
        <ModifierSheet
          key={modifierItem.menuItemId}
          item={modifierItem}
          onConfirm={handleConfirmModifiers}
          onClose={() => setModifierItem(null)}
        />
      ) : null}

      {cartOpen && !orderingDisabled ? (
        <CartSheet
          qrToken={qrToken}
          cart={cart}
          notes={notes}
          onNotesChange={setNotes}
          onStaleMenu={handleStaleMenu}
          onSetQuantity={handleSetQuantity}
          onClose={() => setCartOpen(false)}
          onCreated={handleOrderCreated}
        />
      ) : null}

      {livePayingOrder ? (
        <PaymentSheet
          qrToken={qrToken}
          order={livePayingOrder}
          onClose={() => setPayingOrder(null)}
          onPaid={handlePaid}
        />
      ) : null}

      {billSheetOpen && billQuery.data ? (
        <BillPaySheet
          qrToken={qrToken}
          bill={billQuery.data}
          orders={ordersQuery.data ?? []}
          onClose={() => setBillSheetOpen(false)}
          onPaid={handleBillPaid}
          onOpenSplit={handleOpenSplit}
        />
      ) : null}

      {splitSheetVisible && splitSheet ? (
        <BillSplitSheet
          qrToken={qrToken}
          initialView={splitSheet}
          remainingAmount={splitRemaining}
          onClose={() => setSplitSheet(null)}
        />
      ) : null}
    </div>
  );
}
