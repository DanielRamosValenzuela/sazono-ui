"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock3,
  Flag,
  Flame,
  GripVertical,
  Soup,
  Undo2,
  WifiOff,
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
import type { BranchRole } from "@/shared/types/auth";
import type { StationTicket, StationTicketStatus } from "@/shared/types/kitchen";
import { SelectInput, TextArea } from "@/shared/ui/form-controls";
import { TicketPrintIcon, TicketReprintButton } from "./ticket-print-controls";

const STATION_TICKET_STATUSES: StationTicketStatus[] = [
  "PENDING",
  "IN_PROGRESS",
  "READY",
  "CANCELLED",
];

const KITCHEN_READ_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "KITCHEN", "BAR"];
const KITCHEN_CANCEL_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR"];
const TICKETS_REFETCH_INTERVAL = 8_000;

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

  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function KitchenBoard() {
  const t = useTranslations("KitchenBoard");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const session = useAdminSession();
  const accessToken = session.accessToken;

  const branchAccessList = useMemo(
    () => (session.user ? getBranchAccessList(session.user) : []),
    [session.user]
  );

  const [rawSelectedBranchId, setSelectedBranchId] = useState("");
  const selectedBranchId = branchAccessList.some(
    (branch) => branch.branchId === rawSelectedBranchId
  )
    ? rawSelectedBranchId
    : branchAccessList[0]?.branchId ?? "";

  const selectedBranch: BranchAccess | null =
    branchAccessList.find((branch) => branch.branchId === selectedBranchId) ?? null;

  const canReadKitchen = hasBranchPermission(selectedBranch, KITCHEN_READ_ROLES);
  const canCancel = hasBranchPermission(selectedBranch, KITCHEN_CANCEL_ROLES);

  const [selectedStationId, setSelectedStationId] = useState("");
  const [cancelTarget, setCancelTarget] = useState<StationTicket | null>(null);
  const [reportTarget, setReportTarget] = useState<StationTicket | null>(null);

  const stationsQuery = useQuery({
    queryKey: ["kitchen", "stations", accessToken, selectedBranchId],
    queryFn: () => menusApi.listPreparationStations(accessToken!, selectedBranchId),
    enabled: session.isClientReady && Boolean(accessToken) && Boolean(selectedBranchId) && canReadKitchen,
  });

  const ticketsQuery = useQuery({
    queryKey: ["kitchen", "tickets", accessToken, selectedBranchId, selectedStationId],
    queryFn: () =>
      kitchenApi.listStationTickets(accessToken!, {
        branchId: selectedBranchId,
        ...(selectedStationId ? { preparationStationId: selectedStationId } : {}),
      }),
    enabled: session.isClientReady && Boolean(accessToken) && Boolean(selectedBranchId) && canReadKitchen,
    refetchInterval: TICKETS_REFETCH_INTERVAL,
  });

  const updatingTicketIds = new Set(
    useMutationState({
      filters: { mutationKey: ["kitchen", "update-status"], status: "pending" },
      select: (m) => (m.state.variables as { stationTicketId: string }).stationTicketId,
    }),
  );

  const updateStatusMutation = useMutation({
    mutationKey: ["kitchen", "update-status"],
    mutationFn: ({
      stationTicketId,
      status,
    }: {
      stationTicketId: string;
      status: StationTicketStatus;
    }) => kitchenApi.updateStationTicketStatus(accessToken!, stationTicketId, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["kitchen", "tickets"] });
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: ["kitchen", "tickets"] });
      toast.error(
        error instanceof ApiError && error.status === 409
          ? t("conflictError")
          : error instanceof Error
            ? error.message
            : t("updateError")
      );
    },
  });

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
    updateStatusMutation.mutate(
      { stationTicketId: ticket.stationTicketId, status: target },
      {
        onSuccess: () =>
          toast(t(`returnedTo_${target}`), {
            action: {
              label: t("undo"),
              onClick: () =>
                updateStatusMutation.mutate({
                  stationTicketId: ticket.stationTicketId,
                  status: ticket.status,
                }),
            },
          }),
      }
    );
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

  const dragSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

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

    updateStatusMutation.mutate({
      stationTicketId: ticket.stationTicketId,
      status: targetStatus,
    });
  };

  if (!session.isClientReady) {
    return <Skeleton className="h-96 w-full rounded-3xl" />;
  }

  if (branchAccessList.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-background/45 p-8 text-center text-sm leading-7 text-muted-foreground">
        {t("noRolesDescription")}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-52">
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {t("branchLabel")}
          </label>
          <SelectInput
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

        <div className="min-w-52">
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {t("stationLabel")}
          </label>
          <SelectInput
            value={selectedStationId}
            onChange={(event) => setSelectedStationId(event.target.value)}
            disabled={!canReadKitchen}
          >
            <option value="">{t("stationAll")}</option>
            {(stationsQuery.data ?? []).map((station) => (
              <option key={station.preparationStationId} value={station.preparationStationId}>
                {station.name}
              </option>
            ))}
          </SelectInput>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <PrintStatusIndicator />
          <SoundToggle />
        </div>
      </div>

      {!canReadKitchen ? (
        <div className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive/8 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>{t("readForbiddenDescription")}</p>
        </div>
      ) : (
        <>
        {printerOffline ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded-2xl border border-amber-500/50 bg-amber-500/10 p-3 text-sm font-medium text-amber-800 dark:text-amber-300"
          >
            <WifiOff className="size-4 shrink-0" aria-hidden="true" />
            {t("printerOfflineBanner")}
          </div>
        ) : null}
        <DndContext
          sensors={dragSensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[repeat(3,minmax(0,1fr))]">
            {BOARD_COLUMNS.map((column) => {
              const columnTickets = ticketsByStatus.get(column.status) ?? [];

              return (
                <KitchenColumn key={column.status} column={column} count={columnTickets.length}>
                  {ticketsQuery.isPending ? (
                    <>
                      <Skeleton className="h-28 w-full rounded-2xl" />
                      <Skeleton className="h-28 w-full rounded-2xl" />
                    </>
                  ) : null}

                  {!ticketsQuery.isPending && columnTickets.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-border/70 bg-background/40 p-4 text-center text-xs text-muted-foreground">
                      {t("columnEmpty")}
                    </p>
                  ) : null}

                  {columnTickets.map((ticket) => {
                    const isUpdating = updatingTicketIds.has(ticket.stationTicketId);
                    const sentTime = formatTime(locale, ticket.sentAt);

                    return (
                      <DraggableTicketCard
                        key={ticket.stationTicketId}
                        ticket={ticket}
                        disabled={isUpdating}
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          {ticket.displayNumber ? (
                            <span className="max-w-full font-mono text-base font-bold tabular-nums break-all">
                              {ticket.displayNumber}
                            </span>
                          ) : null}
                          {ticket.isCounter ? (
                            <Badge className="min-w-0 max-w-full bg-primary text-primary-foreground">
                              <span className="min-w-0 truncate">
                              {[t("counterBadge", { ticket: ticket.ticketNumber ?? "" }), ticket.customerLabel]
                                .filter(Boolean)
                                .join(" ")}
                              </span>
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="min-w-0 max-w-full">
                              <span className="min-w-0 truncate">{ticket.tableCode}</span>
                            </Badge>
                          )}
                          <Badge variant="secondary" className="max-w-full shrink-0">
                            {t(`source_${ticket.orderSource}`)}
                          </Badge>
                          <span className="ml-auto flex shrink-0 items-center gap-1.5">
                            <TicketPrintIcon ticket={ticket} />
                            {sentTime ? (
                              <span className="text-xs text-muted-foreground">
                                {sentTime}
                              </span>
                            ) : null}
                          </span>
                        </div>

                        <ul className="mt-2.5 min-w-0 space-y-1 text-sm break-words">
                          {ticket.items.map((item) => (
                            <li key={item.stationTicketItemId} className="min-w-0 text-foreground">
                              <span className="font-semibold tabular-nums">
                                {item.quantity}×
                              </span>{" "}
                              {item.name}
                              {item.modifiers.length > 0 ? (
                                <span className="block pl-4 text-xs font-medium text-primary">
                                  {item.modifiers.join(", ")}
                                </span>
                              ) : null}
                              {item.notes ? (
                                <span className="block pl-4 text-xs text-muted-foreground">
                                  {item.notes}
                                </span>
                              ) : null}
                            </li>
                          ))}
                        </ul>

                        {ticket.orderNotes ? (
                          <p className="mt-2 rounded-lg bg-accent/25 px-2.5 py-1.5 text-xs leading-5 break-words text-accent-foreground">
                            {ticket.orderNotes}
                          </p>
                        ) : null}

                        <div className="mt-3 flex min-w-0 items-center gap-1.5">
                          {column.nextStatus ? (
                            <Button
                              type="button"
                              size="sm"
                              className="min-h-11 flex-1 rounded-full sm:min-h-0"
                              disabled={isUpdating}
                              onClick={() =>
                                updateStatusMutation.mutate({
                                  stationTicketId: ticket.stationTicketId,
                                  status: column.nextStatus as StationTicketStatus,
                                })
                              }
                            >
                              {isUpdating ? <Spinner /> : <Flame className="size-3.5" />}
                              {t(`advanceTo_${column.nextStatus}`)}
                            </Button>
                          ) : (
                            <span className="flex-1 text-center text-xs text-muted-foreground">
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
                              className="size-11 rounded-full text-muted-foreground sm:size-8"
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
                              className="size-11 rounded-full text-muted-foreground sm:size-8"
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
                              className="size-11 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive sm:size-8"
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
        </DndContext>
        </>
      )}

      {cancelTarget ? (
        <CancelTicketDialog
          ticket={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onConfirm={() => {
            updateStatusMutation.mutate({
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
          <DialogDescription>{t("cancelDialogDescription")}</DialogDescription>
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
  count: number;
  children: ReactNode;
};

function KitchenColumn({ column, count, children }: KitchenColumnProps) {
  const tStatus = useTranslations("Shared.stationTicketStatus");
  const { setNodeRef, isOver } = useDroppable({ id: column.status });
  const Icon = column.icon;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "min-w-0 rounded-[1.7rem] border p-4 transition-colors",
        isOver
          ? "border-primary/50 bg-primary/5"
          : "border-border/70 bg-card/70"
      )}
    >
      <div className="flex items-center gap-2 border-b border-border/60 pb-3">
        <Icon className="size-4 text-primary" />
        <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
          {tStatus(column.status)}
        </h2>
        <span className="ml-auto inline-flex size-5 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">
          {count}
        </span>
      </div>

      <div className="mt-3 min-w-0 space-y-3">{children}</div>
    </div>
  );
}

type DraggableTicketCardProps = {
  ticket: StationTicket;
  disabled: boolean;
  children: ReactNode;
};

function DraggableTicketCard({ ticket, disabled, children }: DraggableTicketCardProps) {
  const t = useTranslations("KitchenBoard");
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: ticket.stationTicketId,
    disabled,
  });

  return (
    <article
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.6 : 1,
      }}
      className="relative min-w-0 rounded-2xl border border-border/70 bg-background/70 p-3.5 pl-12 shadow-sm sm:pl-8"
    >
      <button
        type="button"
        className="absolute top-1.5 left-0.5 flex size-11 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground hover:bg-muted sm:top-3.5 sm:left-1.5 sm:size-auto sm:p-1 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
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
