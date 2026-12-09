"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  CheckCheck,
  ChevronDown,
  CreditCard,
  Plus,
  SplitSquareHorizontal,
  Tag,
  Wallet,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/shared/lib/status-tone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { adminApi } from "@/shared/api/admin-api";
import { floorApi } from "@/shared/api/floor-api";
import { ordersApi } from "@/shared/api/orders-api";
import { formatMoney } from "@/shared/lib/format";
import {
  hasBranchPermission,
  type BranchAccess,
} from "@/shared/lib/branch-access";
import type {
  CounterBoardSection,
  CounterSessionListItem,
} from "@/shared/types/floor";
import { getCounterBoard } from "@/shared/api/counter-board-api";
import { useDebouncedValue } from "@/shared/lib/use-debounced-value";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { TextInput } from "@/shared/ui/form-controls";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { TabBar } from "@/shared/ui/tab-bar";
import {
  AbandonSessionDialog,
  AddOrderSheet,
  BillDiscountDialog,
  SplitBillDialog,
} from "@/widgets/floor-console/ui/lazy-dialogs";
import { StationDeliverActions } from "@/widgets/floor-console/ui/station-deliver-actions";
import { BillPayDialog } from "@/features/bill-payment/ui/lazy-bill-pay-dialog";
import {
  COUNTER_ABANDON_ROLES,
  COUNTER_CLOSE_ROLES,
  COUNTER_DISCOUNT_ROLES,
  COUNTER_DELIVER_ROLES,
  COUNTER_PAY_ROLES,
  COUNTER_ROLES,
  COUNTER_SPLIT_ROLES,
} from "./counter-roles";
import { EmptyState } from "@/shared/ui/empty-state";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { pollInterval } from "@/shared/lib/poll-interval";
import {
  PUBLISHED_MENU_ROLES,
  usePrefetchPublishedMenu,
} from "@/widgets/floor-console/model/published-menu";

const COUNTER_REFETCH_INTERVAL = 8_000;
const COUNTER_IDLE_REFETCH_INTERVAL = 20_000;
const LIMIT_PAGE_SIZE = 50;
const DONE_PAGE_SIZE = 10;
const LIMIT_MAX = 200;
const SEARCH_DEBOUNCE_MS = 300;
const SEARCH_MIN_TICKETS = 6;
const CUSTOMER_LABEL_MAX = 40;

type CounterFilter = "all" | CounterBoardSection;
const COUNTER_FILTERS: CounterFilter[] = ["all", "ready", "active", "done"];

export type ServiceView = "floor" | "counter";

type FloorCounterToggleProps = {
  value: ServiceView;
  onChange: (value: ServiceView) => void;
};

export function FloorCounterToggle({
  value,
  onChange,
}: FloorCounterToggleProps) {
  const t = useTranslations("CounterBoard");
  const views: ServiceView[] = ["floor", "counter"];

  return (
    <div data-tour="floor-service-view" className="flex items-center gap-1">
      <TabBar
        variant="segmented"
        className="min-w-0 flex-1"
        tabs={views.map((view) => ({
          id: view,
          label: view === "floor" ? t("viewFloor") : t("viewCounter"),
        }))}
        value={value}
        onChange={onChange}
        label={t("tabsLabel")}
        idPrefix="service-view"
      />
      <LazyInfoTip label={t("infoVirtualLabel")} side="bottom">
        <p>{t("infoVirtualText")}</p>
      </LazyInfoTip>
    </div>
  );
}

function CounterSection({
  id,
  title,
  showTitle = true,
  footer,
  children,
}: {
  id: CounterBoardSection;
  title: string;
  showTitle?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-3">
      <h4
        id={`counter-section-${id}`}
        tabIndex={-1}
        className={cn(
          "text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase outline-none",
          !showTitle && "sr-only",
        )}
      >
        {title}
      </h4>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
      {footer}
    </div>
  );
}

type CounterBoardProps = {
  accessToken: string;
  branchId: string;
  branchAccess: BranchAccess | null;
  partialDeliveryEnabled?: boolean;
  tipPresets?: number[];
  tipDefaultPercent?: number;
};

export function CounterBoard({
  accessToken,
  branchId,
  branchAccess,
  partialDeliveryEnabled = false,
  tipPresets,
  tipDefaultPercent,
}: CounterBoardProps) {
  const t = useTranslations("CounterBoard");
  const queryClient = useQueryClient();
  usePrefetchPublishedMenu(
    accessToken,
    branchId,
    hasBranchPermission(branchAccess, PUBLISHED_MENU_ROLES)
  );
  const [mineOnly, setMineOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<CounterFilter>("all");
  const [limit, setLimit] = useState(LIMIT_PAGE_SIZE);
  const [doneOpen, setDoneOpen] = useState(false);
  const [doneLimit, setDoneLimit] = useState(DONE_PAGE_SIZE);
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const scopeKey = [branchId, mineOnly, debouncedSearch, filter].join("|");
  const [shownScope, setShownScope] = useState(scopeKey);
  const showMoreFocusRef = useRef<CounterBoardSection | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [addOrderSessionId, setAddOrderSessionId] = useState<{
    id: string;
    ticket: number;
  } | null>(null);
  const [payTarget, setPayTarget] = useState<CounterSessionListItem | null>(
    null,
  );
  const [discountTarget, setDiscountTarget] =
    useState<CounterSessionListItem | null>(null);
  const [abandonTarget, setAbandonTarget] =
    useState<CounterSessionListItem | null>(null);
  const [splitTarget, setSplitTarget] = useState<CounterSessionListItem | null>(
    null,
  );
  const previousReadyRef = useRef<{ key: string; ids: Set<string> } | null>(
    null,
  );
  const announceToggleRef = useRef(false);

  const canUse = hasBranchPermission(branchAccess, COUNTER_ROLES);
  const canPay = hasBranchPermission(branchAccess, COUNTER_PAY_ROLES);
  const canDiscount = hasBranchPermission(branchAccess, COUNTER_DISCOUNT_ROLES);
  const canClose = hasBranchPermission(branchAccess, COUNTER_CLOSE_ROLES);
  const canAbandon = hasBranchPermission(branchAccess, COUNTER_ABANDON_ROLES);
  const canDeliver = hasBranchPermission(branchAccess, COUNTER_DELIVER_ROLES);
  const hasSplitRole = hasBranchPermission(branchAccess, COUNTER_SPLIT_ROLES);

  const { data: branchesData } = useQuery({
    queryKey: ["floor", "branch-settings"],
    enabled: hasSplitRole,
    queryFn: () => adminApi.listBranches(accessToken),
  });
  const canSplit =
    hasSplitRole &&
    (branchesData?.find((branch) => branch.branchId === branchId)?.settings
      ?.splitBillEnabled ??
      false);

  const sessionsQuery = useQuery({
    queryKey: [
      "floor",
      "counter-sessions",
      "board",
      branchId,
      mineOnly,
      debouncedSearch,
      filter,
      limit,
      doneLimit,
    ],
    enabled: canUse && Boolean(branchId),
    placeholderData: keepPreviousData,
    gcTime: 30_000,
    refetchInterval: (query) =>
      pollInterval(
        query.state.data && query.state.data.foodPending > 0
          ? COUNTER_REFETCH_INTERVAL
          : COUNTER_IDLE_REFETCH_INTERVAL,
      )(query),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const result = await getCounterBoard(accessToken, {
        branchId,
        mine: mineOnly,
        q: debouncedSearch,
        section: filter === "all" ? undefined : filter,
        limit,
        doneLimit,
      });
      const eligible =
        (filter === "all" || filter === "ready") &&
        debouncedSearch === "" &&
        result.counts.ready === result.sections.ready.length;

      if (!eligible) {
        previousReadyRef.current = null;
        return result;
      }

      const readyNow = new Set(
        result.sections.ready.map((item) => item.tableSessionId),
      );
      const baselineKey = `${branchId}:${mineOnly}:${limit}`;
      const previous =
        previousReadyRef.current?.key === baselineKey
          ? previousReadyRef.current.ids
          : null;

      if (previous) {
        const fresh = result.sections.ready
          .filter((item) => !previous.has(item.tableSessionId))
          .map((item) => item.ticketNumber);

        if (fresh.length > 0) {
          announceToggleRef.current = !announceToggleRef.current;
          setAnnouncement(
            t("announceReady", { tickets: fresh.join(", ") }) +
              (announceToggleRef.current ? " " : ""),
          );
        }
      }

      previousReadyRef.current = { key: baselineKey, ids: readyNow };
      return result;
    },
  });

  const board = sessionsQuery.data;
  const counts = board?.counts;
  const readySessions = board?.sections.ready ?? [];
  const activeSessions = board?.sections.active ?? [];
  const doneSessions = board?.sections.done ?? [];
  const flatSessions = [...readySessions, ...activeSessions, ...doneSessions];

  if (!sessionsQuery.isPlaceholderData && shownScope !== scopeKey) {
    setShownScope(scopeKey);
  }

  const staleScope = sessionsQuery.isPlaceholderData && shownScope !== scopeKey;

  useEffect(() => {
    const section = showMoreFocusRef.current;

    if (!section || sessionsQuery.isPlaceholderData) {
      return;
    }

    showMoreFocusRef.current = null;

    if (!document.getElementById(`counter-more-${section}`)) {
      document.getElementById(`counter-section-${section}`)?.focus();
    }
  }, [board, sessionsQuery.isPlaceholderData]);

  const abandonItem = abandonTarget
    ? (flatSessions.find(
        (item) => item.tableSessionId === abandonTarget.tableSessionId,
      ) ?? abandonTarget)
    : undefined;
  const abandonSummary = abandonItem
    ? {
        remaining: Number(abandonItem.bill.remaining),
        paid: Number(abandonItem.bill.paid),
        inProgressOrders: abandonItem.orders.filter((order) =>
          ["IN_PREPARATION", "PARTIALLY_READY", "READY"].includes(order.status),
        ).length,
      }
    : undefined;

  const refreshCounter = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["floor", "counter-sessions"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["orders", "branch-ready-summary"],
      }),
      queryClient.invalidateQueries({ queryKey: ["billing", "open-bills"] }),
    ]);

  const openMutation = useMutation({
    mutationFn: () => floorApi.openCounterSession(accessToken, { branchId }),
    onSuccess: async (counterSession) => {
      setAddOrderSessionId({
        id: counterSession.tableSessionId,
        ticket: counterSession.ticketNumber,
      });
      await refreshCounter();
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("newOrderError")));
    },
  });

  const renameMutation = useMutation({
    mutationFn: ({ sessionId, label }: { sessionId: string; label: string }) =>
      floorApi.renameCounterSession(accessToken, sessionId, {
        customerLabel: label,
      }),
    onSuccess: () => refreshCounter(),
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("renameError")));
    },
  });

  const deliverMutation = useMutation({
    mutationFn: ({
      orderIds,
      station,
    }: {
      sessionId: string;
      orderIds: string[];
      station?: { orderId: string; stationTicketId: string };
    }) =>
      Promise.all(
        station
          ? [
              ordersApi.deliverOrder(accessToken, station.orderId, [
                station.stationTicketId,
              ]),
            ]
          : orderIds.map((orderId) =>
              ordersApi.deliverOrder(accessToken, orderId),
            ),
      ),
    onSuccess: () => {
      toast.success(t("deliverSuccess"));
    },
    onSettled: () =>
      Promise.all([
        refreshCounter(),
        queryClient.invalidateQueries({ queryKey: ["orders", "session"] }),
      ]),
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("deliverError")));
    },
  });

  const closeMutation = useMutation({
    mutationFn: (sessionId: string) =>
      floorApi.closeTableSession(accessToken, sessionId, {
        closeReason: t("closeReason"),
      }),
    onSuccess: async () => {
      await Promise.all([
        refreshCounter(),
        queryClient.invalidateQueries({
          queryKey: ["billing", "current-bill"],
        }),
      ]);
      toast.success(t("closeSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("closeError")));
    },
  });

  const doneExpanded =
    doneOpen || debouncedSearch !== "" || filter === "done";
  const totalOpen = board?.totalOpen ?? 0;
  const searchActive = debouncedSearch !== "";
  const visibleCount = !counts
    ? 0
    : filter === "all"
      ? counts.total
      : counts[filter];
  const showControls = totalOpen >= SEARCH_MIN_TICKETS || search !== "";
  const showFilters = showControls || filter !== "all";
  const filterLabels: Record<CounterFilter, string> = {
    all: t("filterAll", { count: counts?.total ?? 0 }),
    ready: t("filterReady", { count: counts?.ready ?? 0 }),
    active: t("filterActive", { count: counts?.active ?? 0 }),
    done: t("filterDone", { count: counts?.done ?? 0 }),
  };

  const growLimit = (section: CounterBoardSection) => {
    showMoreFocusRef.current = section;

    if (section === "done") {
      setDoneLimit((current) => Math.min(LIMIT_MAX, current + DONE_PAGE_SIZE));
      return;
    }

    setLimit((current) => Math.min(LIMIT_MAX, current + LIMIT_PAGE_SIZE));
  };

  const renderMore = (
    section: CounterBoardSection,
    total: number,
    shown: number,
  ) => {
    const sectionLimit = section === "done" ? doneLimit : limit;

    if (total <= shown) {
      return null;
    }

    if (sectionLimit >= LIMIT_MAX) {
      return (
        <p className="text-center text-xs text-muted-foreground">
          {t("limitHint")}
        </p>
      );
    }

    return (
      <Button
        id={`counter-more-${section}`}
        type="button"
        variant="outline"
        className="min-h-11 w-full"
        onClick={() => growLimit(section)}
      >
        {t("showMoreCount", { count: total - shown })}
      </Button>
    );
  };

  const renderCard = (item: CounterSessionListItem) => (
    <CounterCard
      key={item.tableSessionId}
      item={item}
      canPay={canPay}
      canDiscount={canDiscount}
      canSplit={canSplit}
      canClose={canClose}
      canAbandon={canAbandon}
      canDeliver={canDeliver}
      accessToken={accessToken}
      partialDeliveryEnabled={partialDeliveryEnabled}
      pendingStationTicketId={
        deliverMutation.isPending &&
        deliverMutation.variables?.sessionId === item.tableSessionId
          ? (deliverMutation.variables?.station?.stationTicketId ?? null)
          : null
      }
      onDeliverStation={(orderId, stationTicketId) =>
        deliverMutation.mutate({
          sessionId: item.tableSessionId,
          orderIds: [],
          station: { orderId, stationTicketId },
        })
      }
      isDelivering={
        deliverMutation.isPending &&
        deliverMutation.variables?.sessionId === item.tableSessionId
      }
      isClosing={
        closeMutation.isPending &&
        closeMutation.variables === item.tableSessionId
      }
      onRename={(label) =>
        renameMutation.mutate({ sessionId: item.tableSessionId, label })
      }
      onAddOrder={() =>
        setAddOrderSessionId({
          id: item.tableSessionId,
          ticket: item.ticketNumber,
        })
      }
      onPay={() => setPayTarget(item)}
      onDiscount={() => setDiscountTarget(item)}
      onSplit={() => setSplitTarget(item)}
      onDeliver={() =>
        deliverMutation.mutate({
          sessionId: item.tableSessionId,
          orderIds: item.orders
            .filter((order) => order.status === "READY")
            .map((order) => order.orderId),
        })
      }
      onClose={() => closeMutation.mutate(item.tableSessionId)}
      onAbandon={() => setAbandonTarget(item)}
    />
  );

  return (
    <section className="space-y-4" aria-labelledby="counter-board-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3
            id="counter-board-title"
            className="font-heading text-xl font-semibold"
          >
            {t("title")}
          </h3>
          <p className="hidden text-sm text-muted-foreground md:block">
            {t("description")}
          </p>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={mineOnly}
            onChange={(event) => setMineOnly(event.target.checked)}
            className="size-4 cursor-pointer rounded border-border accent-primary"
          />
          {t("mineOnly")}
        </label>
      </div>

      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {sessionsQuery.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      ) : null}

      {sessionsQuery.isError ? (
        <InlineAlert
          tone="danger"
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <span>{apiErrorMessage(sessionsQuery.error, t("loadError"))}</span>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => sessionsQuery.refetch()}
          >
            {t("retry")}
          </Button>
        </InlineAlert>
      ) : null}

      {showControls ? (
        <TextInput
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchPlaceholder")}
          className="h-11"
        />
      ) : null}

      {showFilters ? (
        <TabBar
          variant="pills"
          idPrefix="counter-filter"
          label={t("filtersLabel")}
          tabs={COUNTER_FILTERS.map((id) => ({
            id,
            label: filterLabels[id],
          }))}
          value={filter}
          onChange={setFilter}
        />
      ) : null}

      {searchActive && counts ? (
        <p role="status" className="sr-only">
          {t("searchResults", { count: counts.total })}
        </p>
      ) : null}

      {board && totalOpen === 0 ? (
        <EmptyState description={t("empty")} />
      ) : null}

      {board && totalOpen > 0 && searchActive && counts?.total === 0 ? (
        <EmptyState description={t("noResults")} />
      ) : null}

      {board &&
      totalOpen > 0 &&
      !searchActive &&
      filter !== "all" &&
      visibleCount === 0 ? (
        <EmptyState description={t("noResultsFilter")} />
      ) : null}

      <div
        aria-busy={staleScope}
        inert={staleScope}
        className={cn(
          "space-y-4 transition-opacity",
          staleScope && "pointer-events-none opacity-60",
        )}
      >
        {readySessions.length > 0 ? (
          <CounterSection
            id="ready"
            title={t("sectionReady")}
            footer={renderMore(
              "ready",
              counts?.ready ?? 0,
              readySessions.length,
            )}
          >
            {readySessions.map(renderCard)}
          </CounterSection>
        ) : null}

        {activeSessions.length > 0 ? (
          <CounterSection
            id="active"
            title={t("sectionActive")}
            showTitle={(counts?.ready ?? 0) > 0 || (counts?.done ?? 0) > 0}
            footer={renderMore(
              "active",
              counts?.active ?? 0,
              activeSessions.length,
            )}
          >
            {activeSessions.map(renderCard)}
          </CounterSection>
        ) : null}

        {(filter === "all" || filter === "done") && (counts?.done ?? 0) > 0 ? (
          <div className="space-y-3">
            <button
              id="counter-section-done"
              type="button"
              aria-expanded={doneExpanded}
              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-full border border-border/70 bg-card/80 px-4 text-left text-sm font-semibold"
              onClick={() => setDoneOpen((open) => !open)}
            >
              <span>
                {t("sectionDone", { count: counts?.done ?? 0 })}
                <span className="ml-2 font-normal text-muted-foreground">
                  {t("sectionDoneHint")}
                </span>
              </span>
              <ChevronDown
                aria-hidden
                className={cn(
                  "size-4 shrink-0 transition",
                  doneExpanded ? "rotate-180" : "",
                )}
              />
            </button>
            {doneExpanded ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  {doneSessions.map(renderCard)}
                </div>
                {renderMore("done", counts?.done ?? 0, doneSessions.length)}
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="sticky bottom-[max(0.75rem,var(--safe-bottom))] z-10">
        <Button
          type="button"
          size="lg"
          className="min-h-12 w-full shadow-lg"
          disabled={openMutation.isPending}
          onClick={() => openMutation.mutate()}
        >
          {openMutation.isPending ? <Spinner /> : <Plus className="size-4" />}
          {t("newOrder")}
        </Button>
      </div>

      {addOrderSessionId ? (
        <AddOrderSheet
          accessToken={accessToken}
          branchId={branchId}
          tableSessionId={addOrderSessionId.id}
          counterTicketNumber={addOrderSessionId.ticket}
          onClose={() => setAddOrderSessionId(null)}
        />
      ) : null}

      {discountTarget?.billId ? (
        <BillDiscountDialog
          accessToken={accessToken}
          branchId={branchId}
          billId={discountTarget.billId}
          title={t("discountTitle", { ticket: discountTarget.ticketNumber })}
          onClose={() => setDiscountTarget(null)}
        />
      ) : null}

      {payTarget?.billId ? (
        <BillPayDialog
          accessToken={accessToken}
          branchId={branchId}
          billId={payTarget.billId}
          title={t("payTitle", { ticket: payTarget.ticketNumber })}
          remainingAmount={
            flatSessions.find((item) => item.billId === payTarget.billId)
              ?.bill.remaining ?? payTarget.bill.remaining
          }
          tipPresets={tipPresets}
          tipDefaultPercent={tipDefaultPercent}
          resumeCharge={Boolean(payTarget.activeTerminalChargeId)}
          onClose={() => setPayTarget(null)}
        />
      ) : null}

      {splitTarget?.billId ? (
        <SplitBillDialog
          accessToken={accessToken}
          billId={splitTarget.billId}
          remainingAmount={splitTarget.bill.remaining}
          onClose={() => setSplitTarget(null)}
        />
      ) : null}

      {abandonTarget ? (
        <AbandonSessionDialog
          accessToken={accessToken}
          tableSessionId={abandonTarget.tableSessionId}
          summary={abandonSummary}
          onClose={() => setAbandonTarget(null)}
        />
      ) : null}
    </section>
  );
}

type CounterCardProps = {
  item: CounterSessionListItem;
  canPay: boolean;
  canDiscount: boolean;
  canSplit: boolean;
  canClose: boolean;
  canAbandon: boolean;
  canDeliver: boolean;
  accessToken: string;
  partialDeliveryEnabled: boolean;
  pendingStationTicketId: string | null;
  onDeliverStation: (orderId: string, stationTicketId: string) => void;
  isDelivering: boolean;
  isClosing: boolean;
  onRename: (label: string) => void;
  onAddOrder: () => void;
  onPay: () => void;
  onDiscount: () => void;
  onSplit: () => void;
  onDeliver: () => void;
  onClose: () => void;
  onAbandon: () => void;
};

function CounterCard({
  item,
  canPay,
  canDiscount,
  canSplit,
  canClose,
  canAbandon,
  canDeliver,
  accessToken,
  partialDeliveryEnabled,
  pendingStationTicketId,
  onDeliverStation,
  isDelivering,
  isClosing,
  onRename,
  onAddOrder,
  onPay,
  onDiscount,
  onSplit,
  onDeliver,
  onClose,
  onAbandon,
}: CounterCardProps) {
  const t = useTranslations("CounterBoard");
  const viewAsLock = useViewAsLock();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const remaining = Number(item.bill.remaining);
  const hasReadyOrders = item.orders.some((order) => order.status === "READY");
  const isSettled = remaining <= 0;
  const isServed = item.readiness === "DELIVERED" || item.readiness === "EMPTY";
  const canCloseNow = isSettled && isServed;
  const hasNoProducts =
    item.readiness === "EMPTY" ||
    (item.orders.length === 0 && Number(item.bill.total) <= 0);
  const closeHintId = `counter-close-hint-${item.tableSessionId}`;
  const closeHint = canCloseNow
    ? null
    : !isSettled
      ? t("closeBlockedPay", {
          amount: formatMoney(item.bill.remaining, "CLP"),
        })
      : t("closeBlockedDeliver");

  const commitName = () => {
    setEditing(false);
    const next = draft.trim();

    if (next !== (item.customerLabel ?? "")) {
      onRename(next);
    }
  };

  return (
    <Card
      className={cn(
        "rounded-2xl border bg-card/85",
        item.readiness === "READY"
          ? "border-success/50 shadow-md shadow-success/10"
          : "border-border/70",
      )}
    >
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-3xl leading-none font-bold tabular-nums">
              #{item.ticketNumber}
            </p>
            {editing ? (
              <TextInput
                autoFocus
                maxLength={CUSTOMER_LABEL_MAX}
                value={draft}
                placeholder={t("namePlaceholder")}
                aria-label={t("nameLabel", { ticket: item.ticketNumber })}
                className="mt-2 h-11"
                onChange={(event) => setDraft(event.target.value)}
                onBlur={commitName}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.currentTarget.blur();
                  } else if (event.key === "Escape") {
                    setDraft(item.customerLabel ?? "");
                    setEditing(false);
                  }
                }}
              />
            ) : (
              <button
                type="button"
                className="mt-1 min-h-11 min-w-11 max-w-full cursor-pointer truncate text-left text-sm font-medium text-muted-foreground underline-offset-4 hover:underline"
                aria-label={t("nameLabel", { ticket: item.ticketNumber })}
                onClick={() => {
                  setDraft(item.customerLabel ?? "");
                  setEditing(true);
                }}
              >
                {item.customerLabel ?? t("addName")}
              </button>
            )}
          </div>
          <Badge variant={statusTone(item.readiness)} className="shrink-0">
            {t(`readiness_${item.readiness}`)}
          </Badge>
        </div>

        {hasNoProducts ? null : (
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">
              {isSettled ? t("paid") : t("remaining")}
            </span>
            <span className="font-semibold tabular-nums">
              {formatMoney(
                isSettled ? item.bill.total : item.bill.remaining,
                "CLP",
              )}
            </span>
          </div>
        )}

        {item.activeTerminalChargeId ? (
          <Badge className="border-0 bg-amber-500/15 text-amber-700 dark:text-amber-300">
            <CreditCard className="size-3.5" />
            {t("terminalChargeActive")}
          </Badge>
        ) : null}

        {Number(item.bill.discount ?? 0) > 0 ? (
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">{t("discount")}</span>
            <span className="font-semibold tabular-nums">
              - {formatMoney(item.bill.discount ?? 0, "CLP")}
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={onAddOrder}
            disabled={item.bill.status === "PAID"}
          >
            <Plus className="size-4" />
            {t("addOrder")}
          </Button>
          {canPay && item.billId && !isSettled ? (
            <Button
              type="button"
              className="min-h-11"
              title={viewAsLock.title}
              disabled={viewAsLock.locked}
              onClick={onPay}
            >
              <Wallet className="size-4" />
              {item.activeTerminalChargeId ? t("chargeContinue") : t("charge")}
            </Button>
          ) : null}
          {canDiscount && item.billId && item.bill.status !== "PAID" ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={onDiscount}
            >
              <Tag className="size-4" />
              {t("discountAction")}
            </Button>
          ) : null}
          {canSplit && item.billId && !isSettled ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 rounded-full"
              onClick={onSplit}
            >
              <SplitSquareHorizontal className="size-4" />
              {t("splitAction")}
            </Button>
          ) : null}
          {canDeliver && hasReadyOrders ? (
            <Button
              type="button"
              variant="outline"
              className="col-span-2 min-h-11"
              disabled={isDelivering}
              onClick={onDeliver}
            >
              {isDelivering ? <Spinner /> : <CheckCheck className="size-4" />}
              {t("deliver")}
            </Button>
          ) : null}
          {canDeliver &&
          partialDeliveryEnabled &&
          item.orders.some((order) => order.status === "PARTIALLY_READY") ? (
            <div className="col-span-2">
              <CounterStationDeliveries
                accessToken={accessToken}
                tableSessionId={item.tableSessionId}
                pendingTicketId={pendingStationTicketId}
                onDeliver={onDeliverStation}
              />
            </div>
          ) : null}
          {canClose ? (
            <Button
              type="button"
              variant="secondary"
              className="min-h-11"
              disabled={!canCloseNow || isClosing}
              aria-describedby={closeHint ? closeHintId : undefined}
              onClick={onClose}
            >
              {isClosing ? <Spinner /> : null}
              {t("close")}
            </Button>
          ) : null}
          {canAbandon && item.bill.status !== "PAID" ? (
            <Button
              type="button"
              variant="ghost"
              className="min-h-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={onAbandon}
            >
              {t("abandon")}
            </Button>
          ) : null}
        </div>

        {canClose && closeHint ? (
          <p id={closeHintId} className="text-xs text-muted-foreground">
            {closeHint}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

type CounterStationDeliveriesProps = {
  accessToken: string;
  tableSessionId: string;
  pendingTicketId: string | null;
  onDeliver: (orderId: string, stationTicketId: string) => void;
};

function CounterStationDeliveries({
  accessToken,
  tableSessionId,
  pendingTicketId,
  onDeliver,
}: CounterStationDeliveriesProps) {
  const ordersQuery = useQuery({
    queryKey: ["orders", "session", tableSessionId],
    queryFn: () => ordersApi.listSessionOrders(accessToken, tableSessionId),
  });

  return (
    <>
      {(ordersQuery.data ?? []).map((order) => (
        <StationDeliverActions
          key={order.orderId}
          order={order}
          pendingTicketId={pendingTicketId}
          onDeliver={(stationTicketId) => onDeliver(order.orderId, stationTicketId)}
        />
      ))}
    </>
  );
}
