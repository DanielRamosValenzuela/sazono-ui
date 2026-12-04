"use client";

import { useRef, useState, type ReactNode } from "react";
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
  CounterReadiness,
  CounterSessionListItem,
} from "@/shared/types/floor";
import { TextInput } from "@/shared/ui/form-controls";
import { TabBar } from "@/shared/ui/tab-bar";
import {
  AbandonSessionDialog,
  AddOrderSheet,
  BillDiscountDialog,
  SplitBillDialog,
} from "@/widgets/floor-console/ui/lazy-dialogs";
import { StationDeliverActions } from "@/widgets/floor-console/ui/station-deliver-actions";
import { BillPayDialog } from "@/features/bill-payment/ui/bill-pay-dialog";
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
const DONE_PAGE_SIZE = 10;
const SEARCH_MIN_TICKETS = 6;
const FOOD_PENDING_READINESS: CounterReadiness[] = [
  "WAITING",
  "PREPARING",
  "PARTIALLY_READY",
  "READY",
];
const CUSTOMER_LABEL_MAX = 40;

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
    <TabBar
      variant="segmented"
      tabs={views.map((view) => ({
        id: view,
        label: view === "floor" ? t("viewFloor") : t("viewCounter"),
      }))}
      value={value}
      onChange={onChange}
      label={t("tabsLabel")}
      idPrefix="service-view"
    />
  );
}

function sortSessions(items: CounterSessionListItem[]) {
  return [...items].sort((left, right) => {
    const leftReady = left.readiness === "READY" ? 0 : 1;
    const rightReady = right.readiness === "READY" ? 0 : 1;

    if (leftReady !== rightReady) {
      return leftReady - rightReady;
    }

    return (
      new Date(left.openedAt).getTime() - new Date(right.openedAt).getTime()
    );
  });
}

function CounterSection({
  title,
  children,
}: {
  title: string | null;
  children: ReactNode;
}) {
  return (
    <div className="space-y-3">
      {title ? (
        <h4 className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          {title}
        </h4>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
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
  const [doneOpen, setDoneOpen] = useState(false);
  const [doneLimit, setDoneLimit] = useState(DONE_PAGE_SIZE);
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
  const [abandonSessionId, setAbandonSessionId] = useState<string | null>(null);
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
    queryKey: ["floor", "counter-sessions", branchId, mineOnly],
    enabled: canUse && Boolean(branchId),
    placeholderData: keepPreviousData,
    refetchInterval: (query) =>
      pollInterval(
        query.state.data?.some((item) =>
          FOOD_PENDING_READINESS.includes(item.readiness),
        )
          ? COUNTER_REFETCH_INTERVAL
          : COUNTER_IDLE_REFETCH_INTERVAL,
      )(query),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const items = await floorApi.listCounterSessions(
        accessToken,
        branchId,
        mineOnly,
      );
      const readyNow = new Set(
        items
          .filter((item) => item.readiness === "READY")
          .map((item) => item.tableSessionId),
      );
      const baselineKey = `${branchId}:${mineOnly}`;
      const previous =
        previousReadyRef.current?.key === baselineKey
          ? previousReadyRef.current.ids
          : null;

      if (previous) {
        const fresh = items
          .filter(
            (item) =>
              readyNow.has(item.tableSessionId) &&
              !previous.has(item.tableSessionId),
          )
          .map((item) => item.ticketNumber);

        if (fresh.length > 0) {
          announceToggleRef.current = !announceToggleRef.current;
          setAnnouncement(
            t("announceReady", { tickets: fresh.join(", ") }) +
              (announceToggleRef.current ? " " : ""),
          );
        }
      }

      previousReadyRef.current = { key: baselineKey, ids: readyNow };
      return items;
    },
  });

  const abandonItem = sessionsQuery.data?.find(
    (item) => item.tableSessionId === abandonSessionId,
  );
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

  const allSessions = sessionsQuery.data ?? [];
  const searchTerm = search.trim().toLowerCase().replace(/^#/, "");
  const sessions = searchTerm
    ? allSessions.filter(
        (item) =>
          String(item.ticketNumber).includes(searchTerm) ||
          (item.customerLabel ?? "").toLowerCase().includes(searchTerm),
      )
    : allSessions;
  const isDone = (item: CounterSessionListItem) =>
    Number(item.bill.remaining) <= 0 && item.readiness === "DELIVERED";
  const readySessions = sortSessions(
    sessions.filter((item) => item.readiness === "READY"),
  );
  const activeSessions = sortSessions(
    sessions.filter((item) => item.readiness !== "READY" && !isDone(item)),
  );
  const doneSessions = sessions
    .filter((item) => item.readiness !== "READY" && isDone(item))
    .sort(
      (left, right) =>
        new Date(right.openedAt).getTime() - new Date(left.openedAt).getTime(),
    );
  const doneExpanded = doneOpen || Boolean(searchTerm);
  const shownDone = doneSessions.slice(0, doneLimit);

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
      onAbandon={() => setAbandonSessionId(item.tableSessionId)}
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
        <p role="alert" className="text-sm text-destructive">
          {apiErrorMessage(sessionsQuery.error, t("loadError"))}
        </p>
      ) : null}

      {allSessions.length >= SEARCH_MIN_TICKETS || search ? (
        <TextInput
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchPlaceholder")}
          className="h-11"
        />
      ) : null}

      {!sessionsQuery.isPending &&
      !sessionsQuery.isError &&
      allSessions.length === 0 ? (
        <EmptyState description={t("empty")} />
      ) : null}

      {allSessions.length > 0 && sessions.length === 0 ? (
        <EmptyState description={t("noResults")} />
      ) : null}

      <div
        aria-busy={sessionsQuery.isPlaceholderData}
        inert={sessionsQuery.isPlaceholderData}
        className={cn(
          "space-y-4 transition-opacity",
          sessionsQuery.isPlaceholderData && "pointer-events-none opacity-60",
        )}
      >
        {readySessions.length > 0 ? (
          <CounterSection title={t("sectionReady")}>
            {readySessions.map(renderCard)}
          </CounterSection>
        ) : null}

        {activeSessions.length > 0 ? (
          <CounterSection
            title={
              readySessions.length > 0 || doneSessions.length > 0
                ? t("sectionActive")
                : null
            }
          >
            {activeSessions.map(renderCard)}
          </CounterSection>
        ) : null}

        {doneSessions.length > 0 ? (
          <div className="space-y-3">
            <button
              type="button"
              aria-expanded={doneExpanded}
              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-full border border-border/70 bg-card/80 px-4 text-left text-sm font-semibold"
              onClick={() => setDoneOpen((open) => !open)}
            >
              <span>
                {t("sectionDone", { count: doneSessions.length })}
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
                  {shownDone.map(renderCard)}
                </div>
                {doneSessions.length > shownDone.length ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 w-full"
                    onClick={() =>
                      setDoneLimit((limit) => limit + DONE_PAGE_SIZE)
                    }
                  >
                    {t("showMore")}
                  </Button>
                ) : null}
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
            sessionsQuery.data?.find((item) => item.billId === payTarget.billId)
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

      {abandonSessionId ? (
        <AbandonSessionDialog
          accessToken={accessToken}
          tableSessionId={abandonSessionId}
          summary={abandonSummary}
          onClose={() => setAbandonSessionId(null)}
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
