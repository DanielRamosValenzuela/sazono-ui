"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  keepPreviousData,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  AlertCircle,
  Ban,
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock3,
  Flag,
  Flame,
  GripVertical,
  IceCreamCone,
  Maximize2,
  Minimize2,
  Soup,
  TriangleAlert,
  Undo2,
  VolumeX,
  WifiOff,
  Wine,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { useKeepAwake } from "@/features/print-client/native/keep-awake";
import { PrintStatusIndicator } from "@/features/print-client/ui/print-status-indicator";
import { SoundToggle } from "@/features/push-notifications/ui/sound-toggle";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { ApiError } from "@/shared/api/http-client";
import { kitchenApi } from "@/shared/api/kitchen-api";
import { menusApi } from "@/shared/api/menus-api";
import {
  getBranchAccessList,
  hasBranchPermission,
  type BranchAccess,
} from "@/shared/lib/branch-access";
import { ALLERGEN_TAGS } from "@/shared/lib/dietary-tags";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import type { BranchRole } from "@/shared/types/auth";
import type { PreparationStationType } from "@/shared/types/menu";
import type { StationTicket, StationTicketStatus } from "@/shared/types/kitchen";
import { SelectInput, TextArea } from "@/shared/ui/form-controls";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { useNewTicketAlert } from "../model/use-new-ticket-alert";
import { useFillViewportHeight } from "../model/use-fill-viewport-height";
import { SoldOutPanel } from "./sold-out-panel";
import { StatusTabs } from "./status-tabs";
import { TicketPrintIcon, TicketReprintButton } from "./ticket-print-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { EmptyState } from "@/shared/ui/empty-state";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { formatAppDateTime } from "@/shared/lib/format";
import { pollInterval } from "@/shared/lib/poll-interval";

const STATION_TICKET_STATUSES: StationTicketStatus[] = [
  "PENDING",
  "IN_PROGRESS",
  "READY",
  "CANCELLED",
];

const KITCHEN_READ_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "KITCHEN", "BAR"];
const KITCHEN_CANCEL_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR"];
const BILL_CONFLICT_CODES = ["REFUND_REQUIRED", "ORDER_HAS_REFUNDED_ITEMS"];
const TICKETS_REFETCH_INTERVAL = 8_000;
const TICKETS_KEY = ["kitchen", "tickets"] as const;
const UPDATE_STATUS_KEY = ["kitchen", "update-status"] as const;
const SETTLE_DELAY_MS = 500;
const CLOCK_TICK_MS = 30_000;
const WARN_MINUTES = 10;
const LATE_MINUTES = 20;
const TABS_TOP = "top-[calc(4.2rem+var(--safe-top,0px))]";
const BOARD_BOTTOM_PADDING_PX = 32;
const KIOSK_BOTTOM_PADDING_PX = 16;

const STATION_ICONS: Partial<Record<PreparationStationType, typeof ChefHat>> = {
  KITCHEN: ChefHat,
  BAR: Wine,
  DESSERT: IceCreamCone,
};

type MoveVariables = { stationTicketId: string; status: StationTicketStatus };
type Urgency = "normal" | "warn" | "late";

const BOARD_COLUMNS: {
  status: StationTicketStatus;
  icon: typeof Clock3;
  nextStatus: StationTicketStatus | null;
  returnStatus: StationTicketStatus | null;
}[] = [
  { status: "PENDING", icon: Clock3, nextStatus: "IN_PROGRESS", returnStatus: null },
  { status: "IN_PROGRESS", icon: Soup, nextStatus: "READY", returnStatus: "PENDING" },
  { status: "READY", icon: CheckCircle2, nextStatus: null, returnStatus: "IN_PROGRESS" },
];

function formatTime(locale: string, value: string | null) {
  if (!value) {
    return null;
  }

  return formatAppDateTime(value, locale, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ticketMainLabel(ticket: StationTicket) {
  return (
    ticket.displayNumber ??
    (ticket.isCounter ? `#${ticket.ticketNumber ?? ""}` : ticket.tableCode)
  );
}

function allowedTargets(status: StationTicketStatus): StationTicketStatus[] {
  const column = BOARD_COLUMNS.find((candidate) => candidate.status === status);

  return [column?.nextStatus, column?.returnStatus].filter(
    (target): target is StationTicketStatus => Boolean(target)
  );
}

function minutesSince(now: number, value: string | null) {
  if (!value) {
    return null;
  }

  return Math.max(0, Math.floor((now - new Date(value).getTime()) / 60_000));
}

function urgencyOf(status: StationTicketStatus, minutes: number | null): Urgency {
  if (status === "READY" || minutes === null) {
    return "normal";
  }

  if (minutes >= LATE_MINUTES) {
    return "late";
  }

  return minutes >= WARN_MINUTES ? "warn" : "normal";
}

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);

    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}

export function KitchenBoard() {
  useKeepAwake(true);
  const t = useTranslations("KitchenBoard");
  const tStatus = useTranslations("Shared.stationTicketStatus");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const session = useAdminSession();
  const accessToken = session.accessToken;

  const branchAccessList = useMemo(
    () => (session.user ? getBranchAccessList(session.user) : []),
    [session.user]
  );

  const [selectedBranchId, setSelectedBranchId] = useRememberedBranch(
    branchAccessList.map((branch) => branch.branchId)
  );

  const selectedBranch: BranchAccess | null =
    branchAccessList.find((branch) => branch.branchId === selectedBranchId) ?? null;

  const canReadKitchen = hasBranchPermission(selectedBranch, KITCHEN_READ_ROLES);
  const canCancel = hasBranchPermission(selectedBranch, KITCHEN_CANCEL_ROLES);

  const [selectedStationId, setSelectedStationId] = useState("");
  const [cancelTarget, setCancelTarget] = useState<StationTicket | null>(null);
  const [reportTarget, setReportTarget] = useState<StationTicket | null>(null);
  const [mobileStatus, setMobileStatus] = useState<StationTicketStatus>("PENDING");
  const [kiosk, setKiosk] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  useFillViewportHeight(
    gridRef,
    kiosk ? KIOSK_BOTTOM_PADDING_PX : BOARD_BOTTOM_PADDING_PX,
    kiosk
  );

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setKiosk(false);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleKiosk = async () => {
    if (kiosk) {
      setKiosk(false);

      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => undefined);
      }

      return;
    }

    setKiosk(true);

    try {
      await document.documentElement.requestFullscreen?.();
    } catch {
      return;
    }
  };

  const stationsQuery = useQuery({
    queryKey: ["kitchen", "stations", selectedBranchId],
    queryFn: () => menusApi.listPreparationStations(accessToken!, selectedBranchId),
    enabled: session.isClientReady && Boolean(accessToken) && Boolean(selectedBranchId) && canReadKitchen,
    retry: false,
  });

  const stationOptions = useMemo(
    () =>
      (stationsQuery.data ?? []).filter(
        (station) => station.status === "ACTIVE" && station.name.trim() !== ""
      ),
    [stationsQuery.data]
  );

  const ticketsQuery = useQuery({
    queryKey: ["kitchen", "tickets", selectedBranchId, selectedStationId],
    queryFn: () =>
      kitchenApi.listStationTickets(accessToken!, {
        branchId: selectedBranchId,
        ...(selectedStationId ? { preparationStationId: selectedStationId } : {}),
      }),
    enabled: session.isClientReady && Boolean(accessToken) && Boolean(selectedBranchId) && canReadKitchen,
    placeholderData: keepPreviousData,
    refetchInterval: (query) =>
      queryClient.isMutating({ mutationKey: UPDATE_STATUS_KEY }) > 0
        ? false
        : pollInterval(TICKETS_REFETCH_INTERVAL)(query),
    refetchIntervalInBackground: true,
  });

  const updatingTicketIds = new Set(
    useMutationState({
      filters: { mutationKey: UPDATE_STATUS_KEY, status: "pending" },
      select: (m) => (m.state.variables as MoveVariables).stationTicketId,
    }),
  );

  const returnToasts = useRef(new Map<string, string | number>());

  const updateStatusMutation = useMutation({
    mutationKey: UPDATE_STATUS_KEY,
    mutationFn: ({ stationTicketId, status }: MoveVariables) =>
      kitchenApi.updateStationTicketStatus(accessToken!, stationTicketId, { status }),
    onMutate: async ({ stationTicketId, status }) => {
      await queryClient.cancelQueries({ queryKey: TICKETS_KEY });
      const snapshots = queryClient.getQueriesData<StationTicket[]>({
        queryKey: TICKETS_KEY,
      });

      queryClient.setQueriesData<StationTicket[]>({ queryKey: TICKETS_KEY }, (list) =>
        list
          ? status === "CANCELLED"
            ? list.filter((ticket) => ticket.stationTicketId !== stationTicketId)
            : list.map((ticket) =>
                ticket.stationTicketId === stationTicketId ? { ...ticket, status } : ticket
              )
          : list
      );

      return { snapshots };
    },
    onSuccess: (updated) => {
      if (updated.status === "CANCELLED" && updated.refundRequired) {
        toast.warning(t("cancelRefundNotice"));
      }

      queryClient.setQueriesData<StationTicket[]>({ queryKey: TICKETS_KEY }, (list) =>
        list?.map((ticket) =>
          ticket.stationTicketId === updated.stationTicketId
            ? {
                ...ticket,
                status: updated.status,
                startedAt: updated.startedAt,
                completedAt: updated.completedAt,
                print: updated.print ?? ticket.print,
              }
            : ticket
        )
      );
    },
    onError: (error, { stationTicketId }, context) => {
      if (context && queryClient.isMutating({ mutationKey: UPDATE_STATUS_KEY }) <= 1) {
        for (const [key, data] of context.snapshots as [QueryKey, StationTicket[] | undefined][]) {
          queryClient.setQueryData(key, data);
        }
      }

      const returnToast = returnToasts.current.get(stationTicketId);

      if (returnToast !== undefined) {
        toast.dismiss(returnToast);
      }

      toast.error(
        error instanceof ApiError && error.status === 409
          ? BILL_CONFLICT_CODES.includes((error.details as { code?: string } | null)?.code ?? "")
            ? apiErrorMessage(error, t("conflictError"))
            : t("conflictError")
          : apiErrorMessage(error, t("updateError"))
      );
    },
    onSettled: (_data, _error, { stationTicketId }) => {
      returnToasts.current.delete(stationTicketId);
      window.setTimeout(() => {
        if (queryClient.isMutating({ mutationKey: UPDATE_STATUS_KEY }) === 0) {
          void queryClient.invalidateQueries({ queryKey: TICKETS_KEY });
        }
      }, SETTLE_DELAY_MS);
    },
  });

  const moveTicket = (variables: MoveVariables) => {
    const busy =
      queryClient.isMutating({
        mutationKey: UPDATE_STATUS_KEY,
        predicate: (mutation) =>
          (mutation.state.variables as MoveVariables | undefined)?.stationTicketId ===
          variables.stationTicketId,
      }) > 0;

    if (busy) {
      return false;
    }

    updateStatusMutation.mutate(variables);

    return true;
  };
  const reportMutation = useMutation({
    mutationFn: ({
      stationTicketId,
      reason,
    }: {
      stationTicketId: string;
      reason: string;
    }) => kitchenApi.reportStationTicket(accessToken!, stationTicketId, { reason }),
    onSuccess: () => {
      setReportTarget(null);
      toast.success(t("reportSuccess"));
    },
    onError: () => {
      toast.error(t("reportError"));
    },
  });

  const returnTicket = (ticket: StationTicket, target: StationTicketStatus) => {
    if (!moveTicket({ stationTicketId: ticket.stationTicketId, status: target })) {
      return;
    }

    const toastId = toast(t(`returnedTo_${target}`), {
      action: {
        label: t("undo"),
        onClick: () =>
          void moveTicket({ stationTicketId: ticket.stationTicketId, status: ticket.status }),
      },
    });

    returnToasts.current.set(ticket.stationTicketId, toastId);
  };

  const tickets = useMemo(() => ticketsQuery.data ?? [], [ticketsQuery.data]);

  const printerOffline = useMemo(
    () => tickets.some((ticket) => ticket.print?.printerOffline),
    [tickets]
  );

  const ticketsByStatus = useMemo(() => {
    const grouped = new Map<StationTicketStatus, StationTicket[]>();

    for (const ticket of tickets) {
      const list = grouped.get(ticket.status) ?? [];
      list.push(ticket);
      grouped.set(ticket.status, list);
    }

    return grouped;
  }, [tickets]);

  const now = useNow(CLOCK_TICK_MS);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const activeDragTicket = activeDragId
    ? (tickets.find((candidate) => candidate.stationTicketId === activeDragId) ?? null)
    : null;
  const draggingStatus = activeDragTicket?.status ?? null;

  const alert = useNewTicketAlert({
    tickets,
    hasData: ticketsQuery.data !== undefined,
    resetKey: `${selectedBranchId}|${selectedStationId}`,
  });
  const newIdSet = useMemo(() => new Set(alert.newIds), [alert.newIds]);

  const dragSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    setActiveDragId(null);

    if (!over) {
      return;
    }

    const targetStatus = over.id as StationTicketStatus;

    if (!STATION_TICKET_STATUSES.includes(targetStatus)) {
      return;
    }

    const ticket = tickets.find(
      (candidate) => candidate.stationTicketId === active.id
    );

    if (!ticket || ticket.status === targetStatus) {
      return;
    }

    if (!allowedTargets(ticket.status).includes(targetStatus)) {
      toast.error(t("dragNotAllowed"));
      return;
    }

    const column = BOARD_COLUMNS.find((candidate) => candidate.status === ticket.status);

    if (column?.returnStatus === targetStatus) {
      returnTicket(ticket, targetStatus);
      return;
    }

    moveTicket({ stationTicketId: ticket.stationTicketId, status: targetStatus });
  };

  const scrollToNewTicket = () => {
    setMobileStatus("PENDING");
    requestAnimationFrame(() =>
      document
        .getElementById(`kitchen-ticket-${alert.newIds[0]}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" })
    );
  };

  const formatElapsed = (minutes: number) =>
    minutes >= 60
      ? t("elapsedHours", { hours: Math.floor(minutes / 60), minutes: minutes % 60 })
      : t("elapsedMinutes", { minutes });

  if (!session.isClientReady) {
    return <Skeleton className="h-96 w-full rounded-3xl" />;
  }

  if (branchAccessList.length === 0) {
    return (
      <EmptyState description={t("noRolesDescription")} />
    );
  }

  const showStation = !selectedStationId;

  return (
    <div
      className={cn(
        "space-y-4",
        kiosk &&
          "fixed inset-0 z-40 space-y-3 overflow-y-auto bg-background p-4 pt-[max(1rem,var(--safe-top,0px))] pr-[max(1rem,var(--safe-right,0px))] pl-[max(1rem,var(--safe-left,0px))]"
      )}
    >
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <div className="min-w-36 flex-1 sm:min-w-52 sm:flex-none">
          <SelectInput
            aria-label={t("branchLabel")}
            value={selectedBranchId}
            onChange={(event) => setSelectedBranchId(event.target.value)}
          >
            {branchAccessList.map((branch) => (
              <option key={branch.branchId} value={branch.branchId}>
                {branch.branchName}
              </option>
            ))}
          </SelectInput>
        </div>

        {stationsQuery.isError ? null : (
          <div data-tour="kitchen-station" className="min-w-36 flex-1 sm:min-w-52 sm:flex-none">
            <SelectInput
              aria-label={t("stationLabel")}
              value={selectedStationId}
              onChange={(event) => setSelectedStationId(event.target.value)}
              disabled={!canReadKitchen}
            >
              <option value="">{t("stationAll")}</option>
              {stationOptions.map((station) => (
                <option key={station.preparationStationId} value={station.preparationStationId}>
                  {station.name}
                </option>
              ))}
            </SelectInput>
          </div>
        )}

        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:ml-auto sm:w-auto">
          <span data-tour="kitchen-hints" className="inline-flex items-center">
            <LazyInfoTip label={t("infoTimerLabel")} side="bottom">
              <p>{t("infoTimerText")}</p>
            </LazyInfoTip>
            <LazyInfoTip label={t("infoBadgesLabel")} side="bottom">
              <p>{t("infoBadgesText")}</p>
            </LazyInfoTip>
          </span>
          <PrintStatusIndicator />
          <SoundToggle />
          {canReadKitchen && accessToken ? (
            <SoldOutPanel
              accessToken={accessToken}
              branchId={selectedBranchId}
              stationId={selectedStationId}
              enabled={session.isClientReady}
            />
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 rounded-full"
            aria-pressed={kiosk}
            aria-label={t(kiosk ? "kioskExit" : "kioskEnter")}
            title={t(kiosk ? "kioskExit" : "kioskEnter")}
            onClick={() => void toggleKiosk()}
          >
            {kiosk ? (
              <Minimize2 className="size-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="size-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {!canReadKitchen ? (
        <InlineAlert className="flex items-start gap-3 rounded-2xl p-4 text-sm">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>{t("readForbiddenDescription")}</p>
        </InlineAlert>
      ) : (
        <>
        {printerOffline ? (
          <InlineAlert tone="warning" role="status" className="flex items-center gap-3 rounded-2xl p-3 text-sm font-medium">
            <WifiOff className="size-4 shrink-0" aria-hidden="true" />
            {t("printerOfflineBanner")}
          </InlineAlert>
        ) : null}
        {ticketsQuery.isError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/25 bg-destructive/8 p-3 text-sm text-destructive"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">{t("ticketsLoadError")}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => void ticketsQuery.refetch()}
            >
              {t("ticketsRetry")}
            </Button>
          </div>
        ) : null}
        <DndContext
          sensors={dragSensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveDragId(null)}
        >
          <div
            className={cn(
              "sticky z-10 -mx-4 bg-background px-4 py-2 lg:hidden",
              kiosk ? "top-0" : TABS_TOP
            )}
          >
            <StatusTabs
              label={t("statusTabsLabel")}
              value={mobileStatus}
              onChange={setMobileStatus}
              tabs={BOARD_COLUMNS.map((column) => ({
                id: column.status,
                label: tStatus(column.status),
                count: ticketsQuery.isPending
                  ? undefined
                  : (ticketsByStatus.get(column.status) ?? []).length,
              }))}
            />
          </div>
          <div
            ref={gridRef}
            data-tour="kitchen-board"
            aria-busy={ticketsQuery.isPlaceholderData}
            inert={ticketsQuery.isPlaceholderData}
            className={`grid grid-cols-[minmax(0,1fr)] gap-4 transition-opacity lg:grid-cols-[repeat(3,minmax(0,1fr))] lg:mb-0 lg:grid-rows-[minmax(0,1fr)] ${ticketsQuery.isPlaceholderData ? "pointer-events-none opacity-60" : ""}`}
          >
            {BOARD_COLUMNS.map((column) => {
              const columnTickets = ticketsByStatus.get(column.status) ?? [];
              const dropAllowed =
                draggingStatus === null ||
                draggingStatus === column.status ||
                allowedTargets(draggingStatus).includes(column.status);

              return (
                <KitchenColumn
                  key={column.status}
                  column={column}
                  count={ticketsQuery.isPending ? undefined : columnTickets.length}
                  dropAllowed={dropAllowed}
                  activeOnPhone={mobileStatus === column.status}
                >
                  {ticketsQuery.isPending ? (
                    <>
                      <Skeleton className="h-28 w-full rounded-2xl" />
                      <Skeleton className="h-28 w-full rounded-2xl" />
                    </>
                  ) : null}

                  {!ticketsQuery.isPending &&
                  !ticketsQuery.isError &&
                  columnTickets.length === 0 ? (
                    <EmptyState description={t("columnEmpty")} />
                  ) : null}

                  {columnTickets.map((ticket) => {
                    const isUpdating = updatingTicketIds.has(ticket.stationTicketId);
                    const sentTime = formatTime(locale, ticket.sentAt);
                    const waitMinutes = minutesSince(now, ticket.sentAt);
                    const prepMinutes =
                      ticket.status === "IN_PROGRESS" ? minutesSince(now, ticket.startedAt) : null;
                    const urgency = urgencyOf(ticket.status, waitMinutes);
                    const StationIcon = STATION_ICONS[ticket.stationType] ?? ChefHat;
                    const mainLabel = ticketMainLabel(ticket);
                    const placeLabel = ticket.isCounter
                      ? t("counterTag")
                      : ticket.displayNumber
                        ? ticket.tableCode
                        : null;

                    return (
                      <DraggableTicketCard
                        key={ticket.stationTicketId}
                        ticket={ticket}
                        disabled={isUpdating}
                        urgency={urgency}
                        isNew={newIdSet.has(ticket.stationTicketId)}
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="min-w-0 max-w-full font-mono text-xl font-bold tabular-nums break-all">
                            {mainLabel}
                          </span>
                          {placeLabel ? (
                            <Badge
                              variant={ticket.isCounter ? "default" : "outline"}
                              className="h-6 min-w-0 max-w-full px-2.5 text-sm"
                            >
                              <span className="min-w-0 truncate">{placeLabel}</span>
                            </Badge>
                          ) : null}
                          <Badge variant="secondary" className="h-6 max-w-full shrink-0 px-2.5 text-sm">
                            {t(`source_${ticket.orderSource}`)}
                          </Badge>
                          {ticket.allergyAlert ? (
                            <Badge className="h-6 shrink-0 bg-destructive px-2.5 text-sm text-destructive-foreground">
                              <TriangleAlert aria-hidden="true" />
                              {t("allergyBadge")}
                            </Badge>
                          ) : null}
                          {showStation ? (
                            <Badge variant="outline" className="h-6 min-w-0 max-w-full px-2.5 text-sm">
                              <StationIcon aria-hidden="true" />
                              <span className="min-w-0 truncate">{ticket.stationName}</span>
                            </Badge>
                          ) : null}
                          <span className="ml-auto flex shrink-0 items-center gap-1.5">
                            <TicketPrintIcon ticket={ticket} />
                            {sentTime ? (
                              <span className="text-sm text-muted-foreground tabular-nums">
                                {sentTime}
                              </span>
                            ) : null}
                          </span>
                        </div>

                        {ticket.customerLabel ? (
                          <p className="mt-1 line-clamp-2 text-base font-medium break-words">
                            {ticket.customerLabel}
                          </p>
                        ) : null}

                        {ticket.status !== "READY" && waitMinutes !== null ? (
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold tabular-nums",
                                urgency === "late" &&
                                  "bg-destructive/15 text-destructive",
                                urgency === "warn" &&
                                  "bg-amber-500/15 text-amber-800 dark:text-amber-300",
                                urgency === "normal" && "bg-muted text-foreground"
                              )}
                            >
                              <Clock3 className="size-3.5" aria-hidden="true" />
                              {formatElapsed(waitMinutes)}
                            </span>
                            {prepMinutes !== null ? (
                              <span className="text-sm text-muted-foreground tabular-nums">
                                {t("inPrep", { time: formatElapsed(prepMinutes) })}
                              </span>
                            ) : null}
                          </div>
                        ) : null}

                        <ul className="mt-2.5 min-w-0 space-y-1.5 text-base break-words">
                          {ticket.items.map((item) => {
                            const allergens = ALLERGEN_TAGS.filter((tag) =>
                              item.allergens?.includes(tag)
                            );
                            return (
                              <li key={item.stationTicketItemId} className="min-w-0 text-foreground">
                                <span className="font-bold tabular-nums">
                                  {item.quantity}×
                                </span>{" "}
                                {item.name}
                                {item.modifiers.length > 0 ? (
                                  <span className="block pl-4 text-sm font-medium text-primary">
                                    {item.modifiers.join(", ")}
                                  </span>
                                ) : null}
                                {allergens.length > 0 ? (
                                  <span className="block pl-4 text-sm font-bold text-destructive">
                                    {t("allergenLine", {
                                      list: allergens.map((tag) => t(`allergen_${tag}`)).join(", "),
                                    })}
                                  </span>
                                ) : null}
                                {item.notes ? (
                                  <span className="block pl-4 text-sm text-foreground/80">
                                    {item.notes}
                                  </span>
                                ) : null}
                              </li>
                            );
                          })}
                        </ul>

                        {ticket.orderNotes ? (
                          <p className="mt-2 rounded-lg bg-accent/25 px-2.5 py-1.5 text-sm leading-5 break-words text-accent-foreground">
                            {ticket.orderNotes}
                          </p>
                        ) : null}

                        <div className="mt-3 flex min-w-0 flex-wrap items-center gap-1.5">
                          {column.nextStatus ? (
                            <Button
                              type="button"
                              size="sm"
                              className="min-h-11 min-w-0 flex-[1_1_7.5rem] text-base"
                              disabled={isUpdating}
                              onClick={() =>
                                moveTicket({
                                  stationTicketId: ticket.stationTicketId,
                                  status: column.nextStatus as StationTicketStatus,
                                })
                              }
                            >
                              {isUpdating ? <Spinner /> : <Flame className="size-4" />}
                              {t(`advanceTo_${column.nextStatus}`)}
                            </Button>
                          ) : (
                            <span className="min-w-0 flex-[1_1_7.5rem] text-center text-sm text-muted-foreground">
                              {t("readyHint")}
                            </span>
                          )}

                          <TicketReprintButton
                            ticket={ticket}
                            token={accessToken}
                            branchId={selectedBranchId}
                            disabled={isUpdating}
                          />

                          {!canCancel && column.nextStatus ? (
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              className="size-11 rounded-full text-muted-foreground pointer-fine:sm:size-8"
                              aria-label={t("reportTicket")}
                              title={t("reportTicket")}
                              disabled={isUpdating}
                              onClick={() => setReportTarget(ticket)}
                            >
                              <Flag className="size-4" />
                            </Button>
                          ) : null}

                          {column.returnStatus ? (
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              className="size-11 text-muted-foreground"
                              aria-label={t(`returnTo_${column.returnStatus}`)}
                              title={t(`returnTo_${column.returnStatus}`)}
                              disabled={isUpdating}
                              onClick={() => returnTicket(ticket, column.returnStatus as StationTicketStatus)}
                            >
                              <Undo2 className="size-4" />
                            </Button>
                          ) : canCancel ? (
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              className="size-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              aria-label={t("cancelTicket")}
                              title={t("cancelTicket")}
                              disabled={isUpdating}
                              onClick={() => setCancelTarget(ticket)}
                            >
                              <Ban className="size-4" />
                            </Button>
                          ) : null}
                        </div>
                      </DraggableTicketCard>
                    );
                  })}
                </KitchenColumn>
              );
            })}
          </div>
          <DragOverlay>
            {activeDragTicket ? <TicketDragPreview ticket={activeDragTicket} /> : null}
          </DragOverlay>
        </DndContext>
        </>
      )}

      {alert.newIds.length > 0 || alert.soundBlocked ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex flex-wrap justify-center gap-2 px-4">
          {alert.newIds.length > 0 ? (
            <Button
              type="button"
              className="pointer-events-auto min-h-11 rounded-full px-5 text-base shadow-lg"
              onClick={scrollToNewTicket}
            >
              <BellRing className="size-4" aria-hidden="true" />
              {t("newChip", { count: alert.newIds.length })}
            </Button>
          ) : null}
          {alert.soundBlocked ? (
            <Button
              type="button"
              variant="outline"
              className="pointer-events-auto min-h-11 rounded-full bg-background px-5 text-base shadow-lg"
              onClick={() => void alert.unlock()}
            >
              <VolumeX className="size-4" aria-hidden="true" />
              {t("tapToEnableSound")}
            </Button>
          ) : null}
        </div>
      ) : null}

      {cancelTarget ? (
        <CancelTicketDialog
          ticket={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onConfirm={() => {
            moveTicket({
              stationTicketId: cancelTarget.stationTicketId,
              status: "CANCELLED",
            });
            setCancelTarget(null);
          }}
        />
      ) : null}

      {reportTarget ? (
        <ReportTicketDialog
          ticket={reportTarget}
          isPending={reportMutation.isPending}
          onClose={() => setReportTarget(null)}
          onConfirm={(reason) =>
            reportMutation.mutate({
              stationTicketId: reportTarget.stationTicketId,
              reason,
            })
          }
        />
      ) : null}
    </div>
  );
}

type ReportTicketDialogProps = {
  ticket: StationTicket;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
};

function ReportTicketDialog({
  ticket,
  isPending,
  onClose,
  onConfirm,
}: ReportTicketDialogProps) {
  const t = useTranslations("KitchenBoard");
  const [reason, setReason] = useState("");
  const label = ticket.isCounter
    ? [`#${ticket.ticketNumber ?? ""}`, ticket.customerLabel].filter(Boolean).join(" ")
    : ticket.tableCode;
  const summary = ticket.items.map((item) => `${item.quantity}× ${item.name}`).join(", ");
  const trimmed = reason.trim();
  const actionClass = "min-h-11 w-full rounded-full sm:w-auto";

  return (
    <Dialog open onOpenChange={(open) => !open && !isPending && onClose()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{t("reportDialogTitle", { label })}</DialogTitle>
          <p className="rounded-lg bg-muted px-3 py-2 text-sm text-foreground">{summary}</p>
          <DialogDescription>{t("reportDialogDescription")}</DialogDescription>
        </DialogHeader>

        <TextArea
          rows={3}
          maxLength={200}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder={t("reportReasonPlaceholder")}
          aria-label={t("reportReasonLabel")}
        />

        <DialogFooter className="flex-col gap-4 sm:flex-row sm:justify-end sm:gap-6">
          <Button
            type="button"
            variant="outline"
            className={actionClass}
            disabled={isPending}
            onClick={onClose}
          >
            {t("dialogBack")}
          </Button>
          <Button
            type="button"
            className={actionClass}
            disabled={isPending || trimmed.length === 0}
            onClick={() => onConfirm(trimmed)}
          >
            {isPending ? <Spinner /> : <Flag className="size-4" />}
            {t("reportConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type CancelTicketDialogProps = {
  ticket: StationTicket;
  onClose: () => void;
  onConfirm: () => void;
};

function CancelTicketDialog({ ticket, onClose, onConfirm }: CancelTicketDialogProps) {
  const t = useTranslations("KitchenBoard");
  const backRef = useRef<HTMLButtonElement>(null);
  const label = ticket.isCounter
    ? [`#${ticket.ticketNumber ?? ""}`, ticket.customerLabel].filter(Boolean).join(" ")
    : ticket.tableCode;
  const summary = ticket.items.map((item) => `${item.quantity}× ${item.name}`).join(", ");
  const actionClass = "min-h-11 w-full rounded-full sm:w-auto";

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} initialFocus={backRef}>
        <DialogHeader>
          <DialogTitle>{t("cancelDialogTitle", { label })}</DialogTitle>
          <p className="rounded-lg bg-muted px-3 py-2 text-sm text-foreground">{summary}</p>
          <DialogDescription>
            {ticket.paymentPolicy === "PREPAID"
              ? t("cancelDialogDescriptionPaid")
              : ticket.paymentPolicy === "POSTPAID"
                ? t("cancelDialogDescriptionBill")
                : t("cancelDialogDescription")}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="flex-col gap-4 sm:flex-row sm:justify-end sm:gap-6">
          <Button
            ref={backRef}
            type="button"
            variant="outline"
            className={actionClass}
            onClick={onClose}
          >
            {t("dialogBack")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            className={cn(
              actionClass,
              "bg-destructive text-white hover:bg-destructive/90 dark:bg-destructive dark:hover:bg-destructive/90"
            )}
            onClick={onConfirm}
          >
            <Ban className="size-4" />
            {t("cancelConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type KitchenColumnProps = {
  column: (typeof BOARD_COLUMNS)[number];
  count?: number;
  dropAllowed: boolean;
  activeOnPhone: boolean;
  children: ReactNode;
};

function KitchenColumn({ column, count, dropAllowed, activeOnPhone, children }: KitchenColumnProps) {
  const tStatus = useTranslations("Shared.stationTicketStatus");
  const { setNodeRef, isOver } = useDroppable({ id: column.status });
  const Icon = column.icon;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-w-0 flex-col rounded-3xl border transition-colors lg:h-full lg:min-h-0 lg:overflow-hidden",
        isOver && dropAllowed
          ? "border-primary/50 bg-primary/5"
          : "border-border/70 bg-card/70",
        !dropAllowed && "opacity-60",
        !activeOnPhone && "max-lg:hidden"
      )}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-border/60 bg-card px-4 pt-4 pb-3 max-lg:hidden">
        <Icon className="size-5 text-primary" />
        <h2 className="text-sm leading-tight font-semibold uppercase tracking-wide text-foreground xl:text-base">
          {tStatus(column.status)}
        </h2>
        {count === undefined ? (
          <span className="ml-auto size-7" aria-hidden="true" />
        ) : (
          <span className="ml-auto inline-flex size-7 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
            {count}
          </span>
        )}
      </div>

      <div className="min-w-0 space-y-3 px-4 pt-4 pb-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:pt-3">
        {children}
      </div>
    </div>
  );
}

function TicketDragPreview({ ticket }: { ticket: StationTicket }) {
  return (
    <article
      className="min-w-0 cursor-grabbing rounded-2xl border border-primary/60 bg-background p-3.5 pl-8 shadow-xl"
    >
      <p className="font-mono text-xl font-bold tabular-nums break-all">
        {ticketMainLabel(ticket)}
      </p>
      <ul className="mt-2 space-y-1 text-base break-words">
        {ticket.items.slice(0, 4).map((item) => (
          <li key={item.stationTicketItemId} className="min-w-0">
            <span className="font-bold tabular-nums">{item.quantity}×</span> {item.name}
          </li>
        ))}
      </ul>
    </article>
  );
}

type DraggableTicketCardProps = {
  ticket: StationTicket;
  disabled: boolean;
  urgency: Urgency;
  isNew: boolean;
  children: ReactNode;
};

function DraggableTicketCard({
  ticket,
  disabled,
  urgency,
  isNew,
  children,
}: DraggableTicketCardProps) {
  const t = useTranslations("KitchenBoard");
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: ticket.stationTicketId,
    disabled,
  });

  return (
    <article
      ref={setNodeRef}
      id={`kitchen-ticket-${ticket.stationTicketId}`}
      style={{ opacity: isDragging ? 0.4 : 1 }}
      className={cn(
        "relative min-w-0 scroll-mt-48 rounded-2xl border bg-background/70 p-3.5 shadow-sm lg:pl-8",
        urgency === "late" && "border-destructive/70",
        urgency === "warn" && "border-amber-500/70",
        urgency === "normal" && "border-border/70",
        isNew && "ring-2 ring-primary motion-safe:animate-pulse"
      )}
    >
      {isNew ? (
        <Badge className="absolute -top-2.5 right-4 h-6 bg-primary px-2.5 text-sm text-primary-foreground">
          {t("newBadge")}
        </Badge>
      ) : null}
      <button
        type="button"
        className="absolute top-1.5 left-0.5 flex size-11 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground hover:bg-muted pointer-fine:top-3.5 pointer-fine:left-1.5 pointer-fine:size-auto pointer-fine:p-1 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40 max-lg:hidden"
        aria-label={t("ticketDragHandle")}
        disabled={disabled}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-3.5" />
      </button>
      {children}
    </article>
  );
}
