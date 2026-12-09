"use client";

import { formatModifierLines } from "@/shared/lib/modifiers";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  AlertCircle,
  Ban,
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  Clock,
  Copy,
  CircleDot,
  Download,
  ClipboardList,
  DoorOpen,
  Plus,
  Printer,
  QrCode,
  RefreshCcw,
  Tag,
  Wallet,
  Sparkles,
  SplitSquareHorizontal,
  UtensilsCrossed,
  Users,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/shared/lib/status-tone";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { StatusTone } from "@/shared/lib/status-tone";
import Image from "next/image";
import { StatCard } from "@/shared/ui/stat-card";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { BillPayDialog } from "@/features/bill-payment/ui/lazy-bill-pay-dialog";
import { BillPrintButtons } from "@/features/bill-print/ui/bill-print-buttons";
import { adminApi } from "@/shared/api/admin-api";
import { billingApi } from "@/shared/api/billing-api";
import { floorApi } from "@/shared/api/floor-api";
import { ApiError } from "@/shared/api/http-client";
import { ordersApi } from "@/shared/api/orders-api";
import {
  getBranchAccessList,
  hasBranchPermission,
  type BranchAccess,
} from "@/shared/lib/branch-access";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import { formatMoney, formatAppDateTime } from "@/shared/lib/format";
import {
  buildTableQrUrl,
  qrFileName,
  renderTableQr,
} from "@/shared/lib/table-qr";
import type { BranchRole } from "@/shared/types/auth";
import type { BranchOpenBill, CurrentBill } from "@/shared/types/billing";
import type {
  FloorTable,
  TableSessionDetail,
  TableSessionOpenedBy,
  TableSessionSource,
  TableSessionStatus,
} from "@/shared/types/floor";
import type { BranchReadySummaryItem, OrderResponse } from "@/shared/types/order";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { BottomSheet } from "@/shared/ui/bottom-sheet";
import { useHistoryOverlay } from "@/shared/lib/use-history-overlay";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import {
  COUNTER_ROLES,
  CounterBoard,
  FloorCounterToggle,
  type ServiceView,
} from "@/widgets/counter-board";
import {
  AbandonSessionDialog,
  AddOrderSheet,
  BillDiscountDialog,
  ManageTableZonesDialog,
  ManageTablesDialog,
  OpenTableDialog,
  SplitBillDialog,
  TerminalChargesBlock,
  preloadFloorDialogs,
} from "./lazy-dialogs";
import {
  PUBLISHED_MENU_ROLES,
  usePrefetchPublishedMenu,
} from "../model/published-menu";
import { AssistanceStrip } from "./assistance-strip";
import { StationDeliverActions } from "./station-deliver-actions";
import { resolveTipConfig } from "@/shared/lib/tip-config";
import { pollInterval } from "@/shared/lib/poll-interval";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { TableAssignmentRow } from "./table-assignment-row";
import { TableQrPrintSheet } from "./table-qr-print-sheet";
import { FloorKeepAwakeToggle } from "./floor-keep-awake-toggle";
import {
  TableTransferButtons,
  TableTransferDialogs,
  getMergeAvailability,
  useTableTransfer,
} from "./table-transfer";
import { isRedactedValue } from "@/shared/lib/redacted-value";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

interface CreateTableFormValues {
  code: string;
  name: string;
  capacity: number;
}

interface CloseSessionFormValues {
  closeReason: string;
}

type TableFilter = "all" | "available" | "occupied" | "pending" | "stale";

const STALE_SESSION_MINUTES = 30;
const FLOOR_REFETCH_INTERVAL = 15_000;
const LIVE_TIMER_TICK_INTERVAL = 30_000;
const DETAIL_SHEET_REFETCH_INTERVAL = 10_000;

const TABLE_FILTERS: TableFilter[] = ["all", "available", "occupied", "pending", "stale"];

const FLOOR_READ_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "WAITER", "CASHIER", "KITCHEN"];
const FLOOR_OPEN_BILLS_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "CASHIER"];
const FLOOR_CREATE_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR"];
const FLOOR_MULTI_SOURCE_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR"];
const FLOOR_ORDER_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "WAITER", "CASHIER", "KITCHEN"];
const FLOOR_SPLIT_BILL_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "CASHIER"];
const FLOOR_PAY_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "CASHIER"];
const FLOOR_PRINT_BILL_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "CASHIER", "WAITER"];
const DISCOUNT_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "CASHIER"];
const FLOOR_CANCEL_ORDER_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "CASHIER"];
const FLOOR_CANCEL_IN_PRODUCTION_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR"];
const FLOOR_ABANDON_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "CASHIER"];
const FLOOR_MOVE_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "CASHIER", "WAITER"];
const FLOOR_MERGE_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "CASHIER"];
const FLOOR_DELIVER_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR", "CASHIER", "WAITER", "KITCHEN"];
const FLOOR_REASSIGN_ANYONE_ROLES: BranchRole[] = ["ADMIN", "SUPERVISOR"];

function getOpenSources(branchAccess: BranchAccess | null): TableSessionSource[] {
  if (!branchAccess) {
    return [];
  }

  if (branchAccess.roles.some((role) => FLOOR_MULTI_SOURCE_ROLES.includes(role))) {
    return ["WAITER", "CASHIER"];
  }

  const nextSources: TableSessionSource[] = [];

  if (branchAccess.roles.includes("WAITER")) {
    nextSources.push("WAITER");
  }

  if (branchAccess.roles.includes("CASHIER")) {
    nextSources.push("CASHIER");
  }

  return nextSources;
}

const SESSION_STATUS_TONE: Record<TableSessionStatus, StatusTone> = {
  OPEN: "info",
  PAYMENT_COMPLETED: "success",
  CLOSED: "neutral",
  ABANDONED: "destructive",
};

const ITEM_STATUS_TONE: Record<string, StatusTone> = {
  PENDING: "neutral",
  IN_PREPARATION: "info",
  READY: "success",
  DELIVERED: "neutral",
  CANCELLED: "destructive",
};

type TableTileState = "available" | "occupied" | "paid" | "pending" | "disabled";

const TABLE_TILE_LEGEND_STATES: TableTileState[] = [
  "available",
  "occupied",
  "paid",
  "pending",
  "disabled",
];

function getTableTileState(table: FloorTable, remaining: number): TableTileState {
  if (table.status === "DISABLED") {
    return "disabled";
  }

  const session = table.currentSession;
  if (!session) {
    return "available";
  }

  if (remaining > 0) {
    return "pending";
  }

  return session.status === "PAYMENT_COMPLETED" ? "paid" : "occupied";
}

function getTileToneClasses(state: TableTileState) {
  switch (state) {
    case "available":
      return "bg-success/12 text-success ring-success/35";
    case "occupied":
      return "bg-primary/12 text-primary ring-primary/35";
    case "paid":
      return "bg-info/12 text-info ring-info/35";
    case "pending":
      return "bg-destructive/12 text-destructive ring-destructive/35";
    case "disabled":
      return "bg-muted text-muted-foreground ring-border";
  }
}

function getTileDotClasses(state: TableTileState) {
  switch (state) {
    case "available":
      return "bg-success";
    case "occupied":
      return "bg-primary";
    case "paid":
      return "bg-info";
    case "pending":
      return "bg-destructive";
    case "disabled":
      return "bg-muted-foreground";
  }
}

function getTileStatusLabel(
  t: ReturnType<typeof useTranslations<"FloorConsole">>,
  state: TableTileState
) {
  switch (state) {
    case "available":
      return t("tableStatus_AVAILABLE");
    case "occupied":
      return t("tableStatus_OCCUPIED");
    case "paid":
      return t("tileStatus_PAID");
    case "pending":
      return t("tablesFilter_pending");
    case "disabled":
      return t("tableStatus_DISABLED");
  }
}

function formatDateTime(locale: string, value: string) {
  return formatAppDateTime(value, locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatTime(locale: string, value: string) {
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatElapsedMinutes(openedAt: string, now: number) {
  const minutes = Math.max(0, Math.floor((now - new Date(openedAt).getTime()) / 60_000));

  if (minutes < 60) {
    return `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours >= 24) {
    return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  }

  return `${hours}h ${minutes % 60}m`;
}

function isSessionStale(openedAt: string, now: number) {
  return now - new Date(openedAt).getTime() >= STALE_SESSION_MINUTES * 60_000;
}

function isBillSettled(bill: CurrentBill | undefined) {
  return bill ? Number(bill.remainingAmount) <= 0 : false;
}

export function FloorConsole() {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("FloorConsole");
  const tAssign = useTranslations("ConfirmActions.floor.floor-assign-select");
  const tTake = useTranslations("ConfirmActions.floor.floor-take-table");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const session = useAdminSession();
  const accessToken = session.accessToken;
  const currentUser = session.user;
  const branchAccessList = useMemo(
    () => (currentUser ? getBranchAccessList(currentUser) : []),
    [currentUser]
  );

  const [rawSelectedSource, setSelectedSource] = useState<TableSessionSource>("WAITER");
  const [rawFocusedTableId, setFocusedTableId] = useState<string>("");
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const [addOrderOpen, setAddOrderOpen] = useState(false);
  const [abandonOpen, setAbandonOpen] = useState(false);
  const [splitBillOpen, setSplitBillOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [qrPrintTableId, setQrPrintTableId] = useState<string | null | undefined>(
    undefined,
  );
  const [openTableDialogOpen, setOpenTableDialogOpen] = useState(false);
  const [manageZonesOpen, setManageZonesOpen] = useState(false);
  const [manageTablesOpen, setManageTablesOpen] = useState(false);
  const [serviceView, setServiceView] = useState<ServiceView>("floor");

  useEffect(() => {
    const timeoutId = window.setTimeout(preloadFloorDialogs, 3_000);
    return () => window.clearTimeout(timeoutId);
  }, []);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), LIVE_TIMER_TICK_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  const [selectedBranchId, setSelectedBranchId] = useRememberedBranch(
    branchAccessList.map((branch) => branch.branchId)
  );

  const selectedBranch =
    branchAccessList.find((branch) => branch.branchId === selectedBranchId) ?? null;
  const availableOpenSources = useMemo(() => getOpenSources(selectedBranch), [selectedBranch]);
  const selectedSource = availableOpenSources.includes(rawSelectedSource)
    ? rawSelectedSource
    : availableOpenSources[0] ?? "WAITER";

  const canReadFloor = hasBranchPermission(selectedBranch, FLOOR_READ_ROLES);
  const canReadOpenBills = hasBranchPermission(selectedBranch, FLOOR_OPEN_BILLS_ROLES);
  const canCreateTables = hasBranchPermission(selectedBranch, FLOOR_CREATE_ROLES);
  const canAdminTables = hasBranchPermission(selectedBranch, ["ADMIN"]);
  const canAcknowledgeAssistance = hasBranchPermission(selectedBranch, [
    "ADMIN",
    "SUPERVISOR",
    "WAITER",
    "CASHIER",
  ]);
  const canUseCounter = hasBranchPermission(selectedBranch, COUNTER_ROLES);
  const showCounter = canUseCounter && serviceView === "counter";
  const canAddOrder = hasBranchPermission(selectedBranch, FLOOR_ORDER_ROLES);
  const canDeliver = hasBranchPermission(selectedBranch, FLOOR_DELIVER_ROLES);
  usePrefetchPublishedMenu(
    accessToken,
    selectedBranchId,
    session.isClientReady &&
      canAddOrder &&
      hasBranchPermission(selectedBranch, PUBLISHED_MENU_ROLES)
  );
  const canSplitBill = hasBranchPermission(
    selectedBranch,
    FLOOR_SPLIT_BILL_ROLES,
  );
  const canPay = hasBranchPermission(selectedBranch, FLOOR_PAY_ROLES);
  const canPrint = hasBranchPermission(selectedBranch, FLOOR_PRINT_BILL_ROLES);
  const canCancelOrder = hasBranchPermission(selectedBranch, FLOOR_CANCEL_ORDER_ROLES);
  const canCancelInProduction = hasBranchPermission(
    selectedBranch,
    FLOOR_CANCEL_IN_PRODUCTION_ROLES,
  );
  const { confirm: confirmCancelOrder, dialog: cancelOrderDialog } = useConfirm();

  const { data: branchesData } = useQuery({
    queryKey: ["floor", "branch-settings"],
    enabled: session.isClientReady && Boolean(accessToken) && canReadFloor,
    queryFn: () => adminApi.listBranches(accessToken!),
  });
  const isSplitBillEnabled =
    branchesData?.find((branch) => branch.branchId === selectedBranchId)?.settings
      ?.splitBillEnabled ?? false;
  const isPartialDeliveryEnabled =
    branchesData?.find((branch) => branch.branchId === selectedBranchId)?.settings
      ?.partialDeliveryEnabled ?? false;
  const tipConfig = resolveTipConfig(
    branchesData?.find((branch) => branch.branchId === selectedBranchId)?.settings
  );
  const isTableAssignmentEnabled =
    branchesData?.find((branch) => branch.branchId === selectedBranchId)?.settings
      ?.tableAssignmentEnabled ?? false;
  const canReassignAnyone = hasBranchPermission(
    selectedBranch,
    FLOOR_REASSIGN_ANYONE_ROLES,
  );

  const { data: staffListData, isLoading: isStaffListLoading } = useQuery({
    queryKey: ["floor", "branch-staff", selectedBranchId],
    enabled:
      session.isClientReady &&
      Boolean(accessToken) &&
      Boolean(selectedBranchId) &&
      isTableAssignmentEnabled &&
      canReassignAnyone,
    retry: false,
    queryFn: () => floorApi.listBranchStaff(accessToken!, selectedBranchId),
  });
  const [zoneFilter, setZoneFilter] = useState("all");
  const { data: zonesData } = useQuery({
    queryKey: ["floor", "zones", selectedBranchId],
    enabled:
      session.isClientReady &&
      Boolean(accessToken) &&
      Boolean(selectedBranchId) &&
      canReadFloor,
    queryFn: () => floorApi.listZones(accessToken!, selectedBranchId),
  });

  const assignableStaffOptions = useMemo(
    () =>
      (staffListData ?? []).map((staffUser) => ({
        staffUserId: staffUser.staffUserId,
        name: `${staffUser.firstName} ${staffUser.lastName}`.trim(),
      })),
    [staffListData],
  );

  const {
    data: tablesData,
    isLoading: isTablesLoading,
    isPlaceholderData: isTablesPlaceholder,
    isError: isTablesError,
    error: tablesError,
  } = useQuery({
    queryKey: ["floor", "tables", selectedBranchId],
    enabled:
      session.isClientReady &&
      Boolean(accessToken) &&
      Boolean(selectedBranchId) &&
      canReadFloor,
    retry: false,
    placeholderData: keepPreviousData,
    refetchInterval: pollInterval(FLOOR_REFETCH_INTERVAL),
    queryFn: () => floorApi.listTables(accessToken!, selectedBranchId),
  });

  const allTables = useMemo(() => tablesData ?? [], [tablesData]);
  const zones = useMemo(() => zonesData ?? [], [zonesData]);

  const { data: openBillsData } = useQuery({
    queryKey: ["billing", "open-bills", selectedBranchId],
    enabled:
      session.isClientReady &&
      Boolean(accessToken) &&
      Boolean(selectedBranchId) &&
      canReadOpenBills,
    retry: false,
    placeholderData: keepPreviousData,
    refetchInterval: pollInterval(FLOOR_REFETCH_INTERVAL),
    queryFn: () => billingApi.listBranchOpenBills(accessToken!, selectedBranchId),
  });
  const openBillsByTableId = useMemo(() => {
    const map = new Map<string, BranchOpenBill>();
    for (const bill of openBillsData ?? []) {
      if (bill.isCounter) {
        continue;
      }
      map.set(bill.tableId, bill);
    }
    return map;
  }, [openBillsData]);

  const { data: readySummaryData } = useQuery({
    queryKey: ["orders", "branch-ready-summary", selectedBranchId],
    enabled:
      session.isClientReady &&
      Boolean(accessToken) &&
      Boolean(selectedBranchId) &&
      canReadFloor,
    refetchInterval: pollInterval(FLOOR_REFETCH_INTERVAL),
    queryFn: () => ordersApi.listBranchReadySummary(accessToken!, selectedBranchId),
  });

  const [myTablesOnly, setMyTablesOnly] = useState(true);
  const readySummary = useMemo(
    () => (readySummaryData ?? []).filter((entry) => !entry.isCounter),
    [readySummaryData]
  );
  const myReadySummary = useMemo(() => {
    if (!currentUser) {
      return [];
    }
    return readySummary.filter((entry) =>
      isTableAssignmentEnabled
        ? entry.assignedStaffUserId === currentUser.profileId
        : entry.openedByStaffUserId === currentUser.profileId
    );
  }, [readySummary, currentUser, isTableAssignmentEnabled]);
  const visibleReadySummary = myTablesOnly ? myReadySummary : readySummary;

  const seenReadyRef = useRef<Map<string, number> | null>(null);
  useEffect(() => {
    if (!readySummaryData) {
      seenReadyRef.current = null;
      return;
    }
    const next = new Map(
      myReadySummary.map((entry) => [entry.tableSessionId, entry.readyUndeliveredCount]),
    );
    const previous = seenReadyRef.current;
    seenReadyRef.current = next;
    if (!previous) {
      return;
    }
    const fresh = myReadySummary.filter(
      (entry) => entry.readyUndeliveredCount > (previous.get(entry.tableSessionId) ?? 0),
    );
    if (!fresh.length) {
      return;
    }
    try {
      navigator.vibrate?.([120, 60, 120]);
    } catch {}
    for (const entry of fresh) {
      toast(t("readyToast", { table: entry.tableCode }), {
        duration: 8000,
        action: {
          label: t("readyToastOpen"),
          onClick: () => {
            setFocusedTableId(entry.tableId);
            setDetailSheetOpen(true);
          },
        },
      });
    }
  }, [readySummaryData, myReadySummary, t]);

  const readyTotal = myReadySummary.reduce(
    (total, entry) => total + entry.readyUndeliveredCount,
    0,
  );
  useEffect(() => {
    if (readyTotal === 0) {
      return;
    }
    const baseTitle = document.title;
    document.title = `(${readyTotal}) ${baseTitle}`;
    return () => {
      document.title = baseTitle;
    };
  }, [readyTotal]);
  const readySummaryByTableId = useMemo(() => {
    const map = new Map<string, BranchReadySummaryItem>();
    for (const entry of visibleReadySummary) {
      map.set(entry.tableId, entry);
    }
    return map;
  }, [visibleReadySummary]);

  const [tableFilter, setTableFilter] = useState<TableFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const tables = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allTables.filter((table) => {
      if (query) {
        const matchesQuery =
          table.name.toLowerCase().includes(query) ||
          table.code.toLowerCase().includes(query);
        if (!matchesQuery) {
          return false;
        }
      }

      switch (tableFilter) {
        case "available":
          return table.status === "AVAILABLE";
        case "occupied":
          return table.status === "OCCUPIED";
        case "pending": {
          const bill = openBillsByTableId.get(table.tableId);
          return Boolean(bill && Number(bill.remainingAmount) > 0);
        }
        case "stale":
          return Boolean(
            table.currentSession && isSessionStale(table.currentSession.openedAt, now)
          );
        default:
          return true;
      }
    });
  }, [allTables, tableFilter, searchQuery, openBillsByTableId, now]);

  const activeZoneFilter =
    zoneFilter === "all" ||
    zoneFilter === "none" ||
    zones.some((zone) => zone.zoneId === zoneFilter)
      ? zoneFilter
      : "all";

  const tableGroups = useMemo(() => {
    if (!zones.length) {
      return [{ id: "all", name: "", tables }];
    }
    const groups = [
      ...zones.map((zone) => ({
        id: zone.zoneId,
        name: zone.name,
        tables: tables.filter((table) => table.zoneId === zone.zoneId),
      })),
      {
        id: "none",
        name: t("zoneNone"),
        tables: tables.filter(
          (table) => !table.zoneId || !zones.some((zone) => zone.zoneId === table.zoneId),
        ),
      },
    ];
    return groups.filter(
      (group) =>
        group.tables.length > 0 &&
        (activeZoneFilter === "all" || activeZoneFilter === group.id),
    );
  }, [zones, tables, activeZoneFilter, t]);

  const focusedTableId = allTables.some((table) => table.tableId === rawFocusedTableId)
    ? rawFocusedTableId
    : "";
  const focusedTable = allTables.find((table) => table.tableId === focusedTableId) ?? null;

  const focusedTableZone = useMemo(() => {
    if (!focusedTable?.zoneId) {
      return null;
    }
    return zonesData?.find((zone) => zone.zoneId === focusedTable.zoneId) ?? null;
  }, [zonesData, focusedTable]);
  const showZoneWarning = Boolean(
    isTableAssignmentEnabled &&
      focusedTableZone &&
      currentUser &&
      !focusedTableZone.staffUserIds.includes(currentUser.profileId)
  );

  useHistoryOverlay(detailSheetOpen && Boolean(focusedTable), () =>
    setDetailSheetOpen(false),
  );
  useHistoryOverlay(payOpen, () => setPayOpen(false));
  useHistoryOverlay(discountOpen, () => setDiscountOpen(false));
  useHistoryOverlay(splitBillOpen, () => setSplitBillOpen(false));
  useHistoryOverlay(abandonOpen, () => setAbandonOpen(false));
  useHistoryOverlay(openTableDialogOpen, () => setOpenTableDialogOpen(false));
  useHistoryOverlay(manageZonesOpen, () => setManageZonesOpen(false));
  useHistoryOverlay(manageTablesOpen, () => setManageTablesOpen(false));
  useHistoryOverlay(qrPrintTableId !== undefined, () => setQrPrintTableId(undefined));
  const transfer = useTableTransfer();

  const openTableDetail = (tableId: string) => {
    setFocusedTableId(tableId);
    setDetailSheetOpen(true);
  };

  const {
    data: currentSessionData,
    isFetching: isCurrentSessionFetching,
    isError: isCurrentSessionError,
    error: currentSessionError,
  } = useQuery({
    queryKey: ["floor", "current-session", focusedTableId],
    enabled:
      session.isClientReady &&
      Boolean(accessToken) &&
      Boolean(focusedTableId) &&
      Boolean(focusedTable?.currentSession) &&
      canReadFloor,
    retry: false,
    refetchInterval: detailSheetOpen ? DETAIL_SHEET_REFETCH_INTERVAL : false,
    queryFn: () => floorApi.getCurrentSession(accessToken!, focusedTableId),
  });
  const focusedSessionSource =
    currentSessionData?.openedBySource ?? focusedTable?.currentSession?.openedBySource;
  const activeSessionId =
    currentSessionData?.tableSessionId ?? focusedTable?.currentSession?.tableSessionId ?? "";
  const focusedAssignedStaffUserId =
    currentSessionData?.assignedStaffUserId ??
    focusedTable?.currentSession?.assignedStaffUserId ??
    null;
  const assignedRef = useRef(focusedAssignedStaffUserId);
  useEffect(() => {
    assignedRef.current = focusedAssignedStaffUserId;
  }, [focusedAssignedStaffUserId]);

  const {
    data: currentBill,
    isLoading: isCurrentBillLoading,
    isFetching: isCurrentBillFetching,
    error: currentBillError,
  } = useQuery({
    queryKey: ["billing", "current-bill", activeSessionId],
    enabled:
      session.isClientReady &&
      Boolean(accessToken) &&
      Boolean(activeSessionId) &&
      canReadFloor,
    retry: false,
    refetchInterval: detailSheetOpen ? DETAIL_SHEET_REFETCH_INTERVAL : false,
    queryFn: () => billingApi.getCurrentBill(accessToken!, activeSessionId),
  });

  const {
    data: sessionOrdersData,
    isLoading: isSessionOrdersLoading,
    isFetching: isSessionOrdersFetching,
  } = useQuery({
    queryKey: ["orders", "session", activeSessionId],
    enabled:
      session.isClientReady &&
      Boolean(accessToken) &&
      Boolean(activeSessionId) &&
      detailSheetOpen,
    refetchInterval: detailSheetOpen ? DETAIL_SHEET_REFETCH_INTERVAL : false,
    queryFn: () => ordersApi.listSessionOrders(accessToken!, activeSessionId),
  });
  const sessionOrders = useMemo(
    () =>
      [...(sessionOrdersData ?? [])].sort(
        (left, right) =>
          new Date(left.submittedAt ?? left.createdAt).getTime() -
          new Date(right.submittedAt ?? right.createdAt).getTime(),
      ),
    [sessionOrdersData],
  );

  const deliverOrderMutation = useMutation({
    mutationFn: ({
      orderId,
      stationTicketId,
    }: {
      orderId: string;
      stationTicketId?: string;
    }) =>
      ordersApi.deliverOrder(
        accessToken!,
        orderId,
        stationTicketId ? [stationTicketId] : undefined,
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders", "session"] }),
        queryClient.invalidateQueries({ queryKey: ["orders", "branch-ready-summary"] }),
        queryClient.invalidateQueries({ queryKey: ["floor", "counter-sessions"] }),
      ]);
      toast.success(t("deliverSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("deliverError")));
    },
  });

  const cancelOrderMutation = useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason?: string }) =>
      ordersApi.cancelOrder(accessToken!, orderId, { reason }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
        queryClient.invalidateQueries({ queryKey: ["billing"] }),
        queryClient.invalidateQueries({ queryKey: ["kitchen", "tickets"] }),
        queryClient.invalidateQueries({ queryKey: ["floor", "tables"] }),
        queryClient.invalidateQueries({ queryKey: ["floor", "counter-sessions"] }),
      ]);
      toast.success(t("cancelOrderSuccess"));
    },
    onError: (error) => {
      const code =
        error instanceof ApiError &&
        error.details &&
        typeof error.details === "object" &&
        "code" in error.details
          ? (error.details as { code?: unknown }).code
          : undefined;
      toast.error(
        code === "REFUND_REQUIRED"
          ? t("cancelOrderRefundRequired")
          : apiErrorMessage(error, t("cancelOrderError")),
      );
    },
  });

  const requestCancelOrder = async (order: OrderResponse) => {
    const result = await confirmCancelOrder({
      title: t("cancelOrderTitle"),
      description: t("cancelOrderDescription"),
      impact: t("cancelOrderImpact", {
        amount: formatMoney(order.orderTotalAmount, "CLP"),
      }),
      confirmLabel: t("cancelOrderConfirm"),
      tone: "destructive",
      requireReason: true,
      maxReasonLength: 250,
    });
    if (result) {
      cancelOrderMutation.mutate({ orderId: order.orderId, reason: result.reason });
    }
  };

  const createTableForm = useForm<CreateTableFormValues>({
    defaultValues: {
      code: "",
      name: "",
      capacity: 4,
    },
  });
  const closeSessionForm = useForm<CloseSessionFormValues>({
    defaultValues: {
      closeReason: "",
    },
  });

  const createTableMutation = useMutation({
    mutationFn: (values: CreateTableFormValues) =>
      floorApi.createTable(accessToken!, {
        branchId: selectedBranchId,
        code: values.code.trim(),
        name: values.name.trim() || t("createDefaultName", { code: values.code.trim() }),
        capacity: values.capacity,
      }),
    onSuccess: (table) => {
      createTableForm.reset({
        code: "",
        name: "",
        capacity: table.capacity,
      });
      setFocusedTableId(table.tableId);
      void queryClient.invalidateQueries({
        queryKey: ["floor", "tables"],
      });
      toast.success(t("createSuccess", { name: table.name }));
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        createTableForm.setError("code", { type: "duplicate", message: t("createDuplicateCode") });
        createTableForm.setFocus("code");
        return;
      }
      toast.error(apiErrorMessage(error, t("createError")));
    },
  });

  const { confirm: confirmAction, dialog: actionConfirmDialog } = useConfirm();

  const closeTableMutation = useMutation({
    mutationFn: ({
      sessionId,
      values,
      force,
    }: {
      sessionId: string;
      values: CloseSessionFormValues;
      force?: boolean;
    }) =>
      floorApi.closeTableSession(accessToken!, sessionId, {
        closeReason: values.closeReason.trim() || t("closeReasonDefault"),
        ...(force ? { force: true } : {}),
      }),
    onSuccess: async (closedSession) => {
      closeSessionForm.reset({
        closeReason: "",
      });
      await queryClient.invalidateQueries({
        queryKey: ["floor", "tables"],
      });
      queryClient.removeQueries({
        queryKey: ["floor", "current-session", closedSession.tableId],
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["billing", "current-bill"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["orders", "session"],
        }),
      ]);
      setFocusedTableId(closedSession.tableId);
      setDetailSheetOpen(false);
      toast.success(t("closeSuccess"));
    },
    onError: async (error, variables) => {
      const details =
        error instanceof ApiError
          ? (error.details as { code?: string; items?: unknown } | null)
          : null;
      if (
        error instanceof ApiError &&
        error.status === 409 &&
        details?.code === "ORDERS_NOT_DELIVERED"
      ) {
        const items = Array.isArray(details.items)
          ? details.items.filter((item): item is string => typeof item === "string")
          : [];
        const confirmed = await confirmAction({
          title: t("closeUndeliveredTitle"),
          description: t("closeUndeliveredDescription"),
          impact:
            items.length > 0 ? (
              <ul className="list-disc pl-5">
                {items.map((item, index) => (
                  <li key={`${item}-${index}`}>{item}</li>
                ))}
              </ul>
            ) : undefined,
          confirmLabel: t("closeUndeliveredConfirm"),
          tone: "warning",
        });
        if (confirmed) {
          closeTableMutation.mutate({ ...variables, force: true });
        }
        return;
      }
      toast.error(apiErrorMessage(error, t("closeError")));
    },
  });
  const assignTableMutation = useMutation({
    mutationFn: ({
      sessionId,
      staffUserId,
    }: {
      sessionId: string;
      staffUserId?: string;
    }) =>
      floorApi.assignTableSession(
        accessToken!,
        sessionId,
        staffUserId ? { staffUserId } : {},
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["floor", "tables"] }),
        queryClient.invalidateQueries({ queryKey: ["floor", "current-session"] }),
        queryClient.invalidateQueries({
          queryKey: ["orders", "branch-ready-summary"],
        }),
      ]);
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        (error.code === "TABLE_ASSIGNED_TO_OTHER_STAFF" ||
          error.code === "TABLE_ASSIGNMENT_CHANGED")
      ) {
        void queryClient.invalidateQueries({ queryKey: ["floor", "tables"] });
        void queryClient.invalidateQueries({
          queryKey: ["floor", "current-session"],
        });
      }
      toast.error(apiErrorMessage(error, t("assignError")));
    },
  });

  const totalTables = allTables.length;
  const availableTables = allTables.filter((table) => table.status === "AVAILABLE").length;
  const occupiedTables = allTables.filter((table) => table.status === "OCCUPIED").length;

  if (!session.isClientReady) {
    return (
      <Card variant="hero">
        <CardContent className="space-y-3 p-6">
          <span className="sr-only">{t("preparing")}</span>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </CardContent>
      </Card>
    );
  }

  if (!accessToken || !currentUser) {
    return (
      <NoticeCard
        title={t("requireLoginTitle")}
        description={t("requireLoginDescription")}
        actionHref="/admin"
        actionLabel={t("goAdmin")}
      />
    );
  }

  if (currentUser.profileType !== "staff") {
    return (
      <NoticeCard
        title={t("wrongProfileTitle")}
        description={t("wrongProfileDescription")}
        actionHref="/admin"
        actionLabel={t("goAdmin")}
      />
    );
  }

  if (!branchAccessList.length) {
    const onlyInactiveBranches =
      currentUser.profileType === "staff" && currentUser.branchRoles.length > 0;

    return (
      <InlineError
        title={
          onlyInactiveBranches ? t("inactiveBranchesTitle") : t("noRolesTitle")
        }
        description={
          onlyInactiveBranches
            ? t("inactiveBranchesDescription")
            : t("noRolesDescription")
        }
      />
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 flex-1">
      {branchAccessList.length > 1 || availableOpenSources.length > 1 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:max-w-3xl">
          {branchAccessList.length > 1 ? (
            <FieldGroup>
              <FieldLabel htmlFor="floor-branch">{t("branchLabel")}</FieldLabel>
              <SelectInput
                id="floor-branch"
                value={selectedBranchId}
                onChange={(event) => setSelectedBranchId(event.target.value)}
              >
                {branchAccessList.map((branch) => (
                  <option key={branch.branchId} value={branch.branchId}>
                    {branch.branchName}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>
          ) : null}

          {availableOpenSources.length > 1 ? (
            <FieldGroup>
              <FieldLabel htmlFor="floor-source">{t("sourceLabel")}</FieldLabel>
              <SelectInput
                id="floor-source"
                value={selectedSource}
                onChange={(event) =>
                  setSelectedSource(event.target.value as TableSessionSource)
                }
              >
                {availableOpenSources.map((source) => (
                  <option key={source} value={source}>
                    {source === "WAITER" ? t("sourceWaiter") : t("sourceCashier")}
                  </option>
                ))}
              </SelectInput>
              <FieldHint>{t("sourceHint")}</FieldHint>
            </FieldGroup>
          ) : null}
        </div>
      ) : selectedBranch ? (
        <p className="text-sm font-medium text-muted-foreground">{selectedBranch.branchName}</p>
      ) : null}
      </div>
      {canReadFloor ? <FloorKeepAwakeToggle /> : null}
      </div>

      {session.userError ? (
        <InlineError
          title={t("refreshTitle")}
          description={
            apiErrorMessage(session.userError, t("refreshDescription"))
          }
        />
      ) : null}

      {!canReadFloor ? (
        <InlineError
          title={t("readForbiddenTitle")}
          description={t("readForbiddenDescription")}
        />
      ) : (
        <>
          {canUseCounter ? (
            <FloorCounterToggle value={serviceView} onChange={setServiceView} />
          ) : null}

          {showCounter ? (
            <CounterBoard
              accessToken={accessToken}
              branchId={selectedBranchId}
              branchAccess={selectedBranch}
              partialDeliveryEnabled={isPartialDeliveryEnabled}
              tipPresets={tipConfig.presets}
              tipDefaultPercent={tipConfig.defaultPercent}
            />
          ) : (
          <>
          {visibleReadySummary.length > 0 ? (
            <div
              data-tour="floor-ready"
              className="flex flex-wrap items-center gap-2 rounded-3xl border border-primary/20 bg-primary/6 p-3"
            >
              <Bell className="size-4 shrink-0 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                {t("readyStripTitle")}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {visibleReadySummary.map((entry) => (
                  <button
                    key={entry.tableSessionId}
                    type="button"
                    onClick={() => openTableDetail(entry.tableId)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-primary/25 bg-card px-3 py-1 text-xs font-medium text-foreground transition hover:bg-primary/10"
                  >
                    {entry.tableCode}
                    <Badge className="border-0 bg-primary/15 px-1.5 text-primary">
                      {entry.readyUndeliveredCount}
                    </Badge>
                  </button>
                ))}
              </div>
              <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={myTablesOnly}
                  onChange={(event) => setMyTablesOnly(event.target.checked)}
                  className="size-3.5 cursor-pointer rounded border-border accent-primary"
                />
                {t("myTablesOnly")}
              </label>
            </div>
          ) : null}

          <AssistanceStrip
            tables={allTables}
            accessToken={accessToken!}
            branchId={selectedBranchId}
            canAcknowledge={canAcknowledgeAssistance}
            now={now}
            onOpenTable={openTableDetail}
          />

          <Card variant="hero">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary">
                <ClipboardList className="size-4" />
                <p className="text-xs font-semibold uppercase tracking-[0.22em]">
                  {t("tablesEyebrow")}
                </p>
              </div>
              <CardTitle className="text-2xl">{t("tablesTitle")}</CardTitle>
              <CardDescription className="hidden leading-7 md:block">
                {t("tablesDescription")}
              </CardDescription>

              <details className="mt-3 md:hidden">
                <summary className="flex min-h-11 cursor-pointer items-center text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {t("tilesLegendLabel")}
                </summary>
                <TileLegend t={t} className="mt-2" />
              </details>
              <TileLegend t={t} className="mt-4 hidden md:flex" showLabel />

              <div
                role="group"
                data-tour="floor-filters"
                aria-label={t("tablesTitle")}
                className="mt-3 flex flex-wrap items-center gap-2"
              >
                {TABLE_FILTERS.filter(
                  (filter) => filter !== "pending" || canReadOpenBills,
                ).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    aria-pressed={tableFilter === filter}
                    onClick={() => setTableFilter(filter)}
                    className={cn(
                      "min-h-11 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition pointer-fine:min-h-0",
                      tableFilter === filter
                        ? "border-primary/40 bg-primary text-primary-foreground"
                        : "border-border/80 bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {t(`tablesFilter_${filter}`)}
                  </button>
                ))}
                <div className="ml-auto flex flex-wrap gap-2">
                  {canCreateTables ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      title={viewAsLock.title}
                      disabled={viewAsLock.locked}
                      onClick={() => setQrPrintTableId(null)}
                    >
                      <QrCode className="size-3.5" />
                      {t("qrPrintAll")}
                    </Button>
                  ) : null}
                  {canCreateTables ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setManageZonesOpen(true)}
                    >
                      {t("zoneManageAction")}
                    </Button>
                  ) : null}
                  {canCreateTables ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setManageTablesOpen(true)}
                    >
                      {t("manageTablesAction")}
                    </Button>
                  ) : null}
                </div>
              </div>

              {zones.length > 0 ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {[
                    { id: "all", label: t("zoneFilterAll") },
                    ...zones.map((zone) => ({ id: zone.zoneId, label: zone.name })),
                    { id: "none", label: t("zoneNone") },
                  ].map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setZoneFilter(option.id)}
                      className={cn(
                        "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition pointer-coarse:min-h-11",
                        activeZoneFilter === option.id
                          ? "border-primary/40 bg-primary text-primary-foreground"
                          : "border-border/80 bg-card text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="mt-3 max-w-sm">
                <TextInput
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={t("tablesSearchPlaceholder")}
                  aria-label={t("tablesSearchPlaceholder")}
                />
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {isTablesLoading ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  <Skeleton className="h-44 w-full rounded-3xl" />
                  <Skeleton className="h-44 w-full rounded-3xl" />
                  <Skeleton className="h-44 w-full rounded-3xl" />
                </div>
              ) : null}

              {isTablesError ? (
                <InlineError
                  title={t("tablesErrorTitle")}
                  description={
                    apiErrorMessage(tablesError, t("tablesErrorDescription"))
                  }
                />
              ) : null}

              {!isTablesLoading && !tables.length ? (
                <EmptyState description={t("tablesEmpty")} />
              ) : null}

              {tableGroups.map((group) => (
                <section key={group.id} className="space-y-3">
                  {group.name ? (
                    <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                      {group.name}
                      <span className="ml-2 font-medium tabular-nums">{group.tables.length}</span>
                    </h3>
                  ) : null}
                <div
                  aria-busy={isTablesPlaceholder}
                  inert={isTablesPlaceholder}
                  className={`grid grid-cols-3 gap-3 transition-opacity sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 ${isTablesPlaceholder ? "pointer-events-none opacity-60" : ""}`}
                >
                {group.tables.map((table) => {
                  const readyEntry = readySummaryByTableId.get(table.tableId);
                  const bill = openBillsByTableId.get(table.tableId);
                  const remaining = bill ? Number(bill.remainingAmount) : 0;
                  const tileState = getTableTileState(table, remaining);
                  const elapsed = table.currentSession
                    ? formatElapsedMinutes(table.currentSession.openedAt, now)
                    : null;
                  const stale = Boolean(
                    table.currentSession && isSessionStale(table.currentSession.openedAt, now)
                  );

                  const ariaLabelParts = [table.code, getTileStatusLabel(t, tileState)];
                  if (elapsed) {
                    ariaLabelParts.push(t("tileAriaOpenSince", { elapsed }));
                  }
                  if (stale) {
                    ariaLabelParts.push(t("tablesFilter_stale"));
                  }
                  const assistanceRequests = table.assistanceRequests ?? [];
                  for (const request of assistanceRequests) {
                    ariaLabelParts.push(t(`assistType_${request.type}`));
                  }
                  if (readyEntry) {
                    ariaLabelParts.push(
                      t("readyBadge", { count: readyEntry.readyUndeliveredCount })
                    );
                  }
                  if (bill?.activeSplit) {
                    ariaLabelParts.push(t("splitTileLabel"));
                  }
                  const ariaLabel = ariaLabelParts.join(", ");

                  return (
                    <button
                      key={table.tableId}
                      type="button"
                      onClick={() => openTableDetail(table.tableId)}
                      data-tour={
                        table.tableId === tableGroups[0]?.tables[0]?.tableId
                          ? "floor-table"
                          : undefined
                      }
                      aria-label={ariaLabel}
                      title={ariaLabel}
                      className={cn(
                        "flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition hover:shadow-md",
                        assistanceRequests.length > 0
                          ? "border-warning/60 bg-warning/10 shadow-md"
                          : readyEntry
                          ? "border-primary/45 bg-primary/6 shadow-md shadow-primary/10"
                          : tileState === "pending"
                            ? "border-destructive/30 bg-destructive/4"
                            : "border-border/70 bg-background/55"
                      )}
                    >
                      <span
                        className={cn(
                          "relative flex size-12 shrink-0 items-center justify-center rounded-full ring-2",
                          getTileToneClasses(tileState)
                        )}
                      >
                        <UtensilsCrossed className="size-5" />
                        {readyEntry ? (
                          <span className="absolute -top-1 -right-1 flex size-[1.15rem] items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground ring-2 ring-card">
                            {readyEntry.readyUndeliveredCount}
                          </span>
                        ) : null}
                        {assistanceRequests.length > 0 ? (
                          <span className="absolute -top-1 -left-1 flex size-[1.15rem] items-center justify-center rounded-full bg-warning text-warning-foreground ring-2 ring-card">
                            <BellRing className="size-2.5" />
                          </span>
                        ) : null}
                        {stale ? (
                          <span className="absolute -bottom-1 -left-1 flex size-[1.15rem] items-center justify-center rounded-full bg-orange-500 text-white ring-2 ring-card">
                            <Clock className="size-2.5" />
                          </span>
                        ) : null}
                        {bill?.activeSplit ? (
                          <span
                            aria-hidden
                            className="absolute -right-1 -bottom-1 flex size-[1.15rem] items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card"
                          >
                            <SplitSquareHorizontal className="size-2.5" />
                          </span>
                        ) : null}
                      </span>
                      <span className="text-sm font-semibold tabular-nums">{table.code}</span>
                      <span className="h-[1.05rem] text-[0.7rem] font-medium tabular-nums text-muted-foreground">
                        {elapsed ?? ""}
                      </span>
                    </button>
                  );
                })}
              </div>
                </section>
              ))}
            </CardContent>
          </Card>

          <section className="grid grid-cols-3 gap-2 md:gap-4">
            <StatCard
              size="xs"
              icon={<UtensilsCrossed />}
              label={t("metricTables")}
              value={String(totalTables)}
            />
            <StatCard
              size="xs"
              icon={<CircleDot />}
              label={t("metricAvailable")}
              value={String(availableTables)}
            />
            <StatCard
              size="xs"
              icon={<DoorOpen />}
              label={t("metricOccupied")}
              value={String(occupiedTables)}
            />
          </section>

          {canCreateTables ? (
          <Card variant="hero">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary">
                <Plus className="size-4" />
                <p className="text-xs font-semibold uppercase tracking-[0.22em]">
                  {t("createEyebrow")}
                </p>
              </div>
              <CardTitle className="text-2xl">{t("createTitle")}</CardTitle>
              <CardDescription className="leading-7">
                {canCreateTables ? t("createDescription") : t("createForbidden")}
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form
                noValidate
                onSubmit={createTableForm.handleSubmit((values) =>
                  createTableMutation.mutate(values)
                )}
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-start"
              >
                <FieldGroup>
                  <FieldLabel htmlFor="table-code">{t("codeLabel")}</FieldLabel>
                  <TextInput
                    id="table-code"
                    placeholder="M01"
                    maxLength={20}
                    aria-invalid={Boolean(createTableForm.formState.errors.code)}
                    aria-describedby={
                      createTableForm.formState.errors.code ? "table-code-error" : undefined
                    }
                    disabled={!canCreateTables || createTableMutation.isPending}
                    {...createTableForm.register("code", {
                      required: t("createCodeRequired"),
                      validate: (value) => value.trim().length > 0 || t("createCodeRequired"),
                      onChange: () => createTableForm.clearErrors("code"),
                    })}
                  />
                  {createTableForm.formState.errors.code ? (
                    <p id="table-code-error" role="alert" className="text-xs text-destructive">
                      {createTableForm.formState.errors.code.message}
                    </p>
                  ) : null}
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel htmlFor="table-name">{t("nameLabel")}</FieldLabel>
                  <TextInput
                    id="table-name"
                    placeholder={t("namePlaceholder")}
                    maxLength={80}
                    disabled={!canCreateTables || createTableMutation.isPending}
                    {...createTableForm.register("name")}
                  />
                  <FieldHint>{t("createNameHint")}</FieldHint>
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel htmlFor="table-capacity">{t("capacityLabel")}</FieldLabel>
                  <TextInput
                    id="table-capacity"
                    type="number"
                    min={1}
                    max={24}
                    aria-invalid={Boolean(createTableForm.formState.errors.capacity)}
                    aria-describedby={
                      createTableForm.formState.errors.capacity ? "table-capacity-error" : undefined
                    }
                    disabled={!canCreateTables || createTableMutation.isPending}
                    {...createTableForm.register("capacity", {
                      valueAsNumber: true,
                      validate: (value) =>
                        (Number.isInteger(value) && value >= 1 && value <= 24) ||
                        t("createCapacityInvalid"),
                    })}
                  />
                  {createTableForm.formState.errors.capacity ? (
                    <p id="table-capacity-error" role="alert" className="text-xs text-destructive">
                      {createTableForm.formState.errors.capacity.message}
                    </p>
                  ) : null}
                </FieldGroup>

                <Button
                  type="submit"
                  title={viewAsLock.title}
                  size="lg"
                  disabled={!canCreateTables || createTableMutation.isPending || viewAsLock.locked}
                >
                  {createTableMutation.isPending ? (
                    <>
                      <Spinner />
                      {t("createSubmitting")}
                    </>
                  ) : (
                    t("createSubmit")
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
          ) : null}
          </>
          )}
        </>
      )}

      {detailSheetOpen && focusedTable ? (
        <TableDetailSheet
          accessToken={accessToken}
          branchId={selectedBranchId}
          table={focusedTable}
          session={currentSessionData}
          sessionSource={focusedSessionSource}
          activeSessionId={activeSessionId}
          isSessionFetching={
            isCurrentSessionFetching ||
            isCurrentBillFetching ||
            isSessionOrdersFetching
          }
          isSessionError={isCurrentSessionError}
          sessionError={currentSessionError}
          orders={sessionOrders}
          isOrdersLoading={isSessionOrdersLoading}
          canAddOrder={canAddOrder}
          canDeliver={canDeliver}
          partialDeliveryEnabled={isPartialDeliveryEnabled}
          canOpenTable={
            isTableOpenable(focusedTable, availableOpenSources) && !focusedTable.currentSession
          }
          onOpenTable={() => setOpenTableDialogOpen(true)}
          onDeliverOrder={(orderId, stationTicketId) =>
            deliverOrderMutation.mutate({ orderId, stationTicketId })
          }
          isDelivering={deliverOrderMutation.isPending}
          deliveringOrderId={deliverOrderMutation.variables?.orderId}
          deliveringStationTicketId={
            deliverOrderMutation.variables?.stationTicketId ?? null
          }
          onAddOrderClick={() => setAddOrderOpen(true)}
          canCancelOrder={canCancelOrder}
          canCancelInProduction={canCancelInProduction}
          cancellingOrderId={
            cancelOrderMutation.isPending ? cancelOrderMutation.variables.orderId : undefined
          }
          onCancelOrder={(order) => void requestCancelOrder(order)}
          bill={currentBill}
          billError={currentBillError}
          canAbandon={hasBranchPermission(selectedBranch, FLOOR_ABANDON_ROLES)}
          canSplitBill={canSplitBill && isSplitBillEnabled}
          canDiscount={hasBranchPermission(selectedBranch, DISCOUNT_ROLES)}
          canPay={canPay}
          canPrint={canPrint}
          canManageQr={canCreateTables}
          onQrPrintClick={() => setQrPrintTableId(focusedTable.tableId)}
          isTableAssignmentEnabled={isTableAssignmentEnabled}
          canReassignAnyone={canReassignAnyone}
          currentUserId={currentUser.profileId}
          assignedStaffUserId={focusedAssignedStaffUserId}
          assignedStaffName={
            currentSessionData?.assignedStaffName ??
            focusedTable?.currentSession?.assignedStaffName ??
            null
          }
          assignableStaffOptions={assignableStaffOptions}
          isStaffListLoading={isStaffListLoading}
          isAssigning={assignTableMutation.isPending}
          onAssign={async (staffUserId) => {
            if (!activeSessionId) {
              return;
            }
            const previousStaffUserId = focusedAssignedStaffUserId;
            const sessionId = activeSessionId;
            if (
              !staffUserId &&
              previousStaffUserId &&
              previousStaffUserId !== currentUser.profileId
            ) {
              const confirmed = await confirmAction({
                title: t("takeConfirmTitle"),
                description: t("takeConfirmDescription"),
                impact: showZoneWarning ? t("takeZoneWarning") : undefined,
                confirmLabel: t("takeTableAction"),
              });
              if (!confirmed) {
                return;
              }
            }
            assignTableMutation.mutate(
              { sessionId, staffUserId },
              {
                onSuccess: () => {
                  const newAssigneeId = staffUserId ?? currentUser.profileId;
                  const isTake = !staffUserId;
                  if (!previousStaffUserId || (isTake && !canReassignAnyone)) {
                    toast.success(t("assignSuccess"));
                    return;
                  }
                  const name = isTake
                    ? ""
                    : (assignableStaffOptions.find(
                        (option) => option.staffUserId === staffUserId,
                      )?.name ?? "");
                  const copy = isTake ? tTake : tAssign;
                  toast.success(copy("title"), {
                    description: isTake
                      ? copy("description")
                      : copy("description", { name }),
                    duration: 6000,
                    action: {
                      label: copy("confirm"),
                      onClick: () => {
                        if (assignedRef.current !== newAssigneeId) {
                          return;
                        }
                        assignTableMutation.mutate(
                          { sessionId, staffUserId: previousStaffUserId },
                          { onSuccess: () => toast.success(t("assignSuccess")) },
                        );
                      },
                    },
                  });
                },
              },
            );
          }}
          closeForm={closeSessionForm}
          isClosing={closeTableMutation.isPending}
          isLoadingBill={isCurrentBillLoading}
          isSettled={isBillSettled(currentBill)}
          locale={locale}
          transferActions={
            activeSessionId && focusedTable.currentSession ? (
              <TableTransferButtons
                canMove={hasBranchPermission(selectedBranch, FLOOR_MOVE_ROLES)}
                canMerge={
                  canReadOpenBills &&
                  hasBranchPermission(selectedBranch, FLOOR_MERGE_ROLES)
                }
                mergeAvailability={getMergeAvailability(currentBill)}
                onMove={() => transfer.openMove(activeSessionId, focusedTable.tableId)}
                onMerge={() =>
                  transfer.openMerge({
                    tableSessionId: activeSessionId,
                    tableId: focusedTable.tableId,
                    tableName: focusedTable.name,
                    orderCount: sessionOrders.filter((order) => order.status !== "CANCELLED")
                      .length,
                    amount: Number(currentBill?.totalAmount ?? 0),
                  })
                }
              />
            ) : null
          }
          onAbandonClick={() => setAbandonOpen(true)}
          onSplitBillClick={() => setSplitBillOpen(true)}
          onDiscountClick={() => setDiscountOpen(true)}
          onPayClick={() => setPayOpen(true)}
          onCloseSubmit={(values) => {
            if (!activeSessionId) {
              return;
            }
            closeTableMutation.mutate({ sessionId: activeSessionId, values });
          }}
          onRefresh={() => {
            void Promise.all([
              queryClient.invalidateQueries({ queryKey: ["floor", "current-session"] }),
              queryClient.invalidateQueries({ queryKey: ["orders", "session"] }),
              queryClient.invalidateQueries({ queryKey: ["billing", "current-bill"] }),
              queryClient.invalidateQueries({ queryKey: ["payments", "bill-split"] }),
            ]);
          }}
          onClose={() => setDetailSheetOpen(false)}
          t={t}
        />
      ) : null}

      {cancelOrderDialog}

      {addOrderOpen && activeSessionId ? (
        <AddOrderSheet
          accessToken={accessToken!}
          branchId={selectedBranchId}
          tableSessionId={activeSessionId}
          onClose={() => setAddOrderOpen(false)}
        />
      ) : null}

      {abandonOpen && activeSessionId ? (
        <AbandonSessionDialog
          accessToken={accessToken!}
          tableSessionId={activeSessionId}
          summary={
            currentBill
              ? {
                  remaining: Number(currentBill.remainingAmount),
                  paid: Math.max(
                    0,
                    Number(currentBill.totalAmount) - Number(currentBill.remainingAmount),
                  ),
                  inProgressOrders: sessionOrders.filter((order) =>
                    ["IN_PREPARATION", "PARTIALLY_READY", "READY"].includes(
                      order.status,
                    ),
                  ).length,
                }
              : undefined
          }
          onAbandoned={() => setDetailSheetOpen(false)}
          onClose={() => setAbandonOpen(false)}
        />
      ) : null}

      <TableTransferDialogs
        request={transfer.request}
        accessToken={accessToken!}
        tables={allTables}
        zones={zones}
        openBillsByTableId={openBillsByTableId}
        onTransferred={setFocusedTableId}
        onClose={transfer.close}
      />

      {payOpen && currentBill ? (
        <BillPayDialog
          accessToken={accessToken!}
          branchId={selectedBranchId}
          billId={currentBill.billId}
          title={t("payTableTitle", { table: focusedTable?.name ?? "" })}
          remainingAmount={currentBill.remainingAmount}
          tipPresets={tipConfig.presets}
          tipDefaultPercent={tipConfig.defaultPercent}
          onClose={() => setPayOpen(false)}
        />
      ) : null}

      {qrPrintTableId !== undefined ? (
        <TableQrPrintSheet
          tables={
            qrPrintTableId
              ? allTables.filter((table) => table.tableId === qrPrintTableId)
              : allTables
          }
          branchName={selectedBranch?.branchName ?? ""}
          onClose={() => setQrPrintTableId(undefined)}
        />
      ) : null}

      {discountOpen && currentBill ? (
        <BillDiscountDialog
          accessToken={accessToken!}
          branchId={selectedBranchId}
          billId={currentBill.billId}
          onClose={() => setDiscountOpen(false)}
        />
      ) : null}

      {splitBillOpen && currentBill ? (
        <SplitBillDialog
          accessToken={accessToken!}
          billId={currentBill.billId}
          remainingAmount={currentBill.remainingAmount}
          onClose={() => setSplitBillOpen(false)}
        />
      ) : null}

      {openTableDialogOpen && focusedTable ? (
        <OpenTableDialog
          accessToken={accessToken!}
          branchId={selectedBranchId}
          table={focusedTable}
          openedBySource={selectedSource}
          showZoneWarning={showZoneWarning}
          onOpened={async (openedSession: TableSessionDetail) => {
            setOpenTableDialogOpen(false);
            setFocusedTableId(openedSession.tableId);
            queryClient.setQueryData(
              ["floor", "current-session", openedSession.tableId],
              openedSession
            );
            queryClient.setQueryData<FloorTable[]>(
              ["floor", "tables", selectedBranchId],
              (tables) =>
                tables?.map((table) =>
                  table.tableId === openedSession.tableId
                    ? {
                        ...table,
                        status: "OCCUPIED",
                        currentSession: {
                          tableSessionId: openedSession.tableSessionId,
                          status: openedSession.status,
                          openedBySource: openedSession.openedBySource,
                          openedAt: openedSession.openedAt,
                          assignedStaffUserId: openedSession.assignedStaffUserId,
                          guestCount: openedSession.guestCount,
                        },
                      }
                    : table
                )
            );
            toast.success(t("openSuccess"));
            void Promise.all([
              queryClient.invalidateQueries({ queryKey: ["floor", "tables"] }),
              queryClient.invalidateQueries({
                queryKey: ["floor", "current-session", openedSession.tableId],
              }),
            ]);
          }}
          onClose={() => setOpenTableDialogOpen(false)}
        />
      ) : null}

      {actionConfirmDialog}

      {manageTablesOpen ? (
        <ManageTablesDialog
          accessToken={accessToken!}
          tables={allTables}
          canAdmin={canAdminTables}
          onClose={() => setManageTablesOpen(false)}
        />
      ) : null}

      {manageZonesOpen ? (
        <ManageTableZonesDialog
          accessToken={accessToken!}
          branchId={selectedBranchId}
          tables={allTables}
          onClose={() => setManageZonesOpen(false)}
        />
      ) : null}
    </div>
  );
}

function isTableOpenable(table: FloorTable, availableOpenSources: TableSessionSource[]) {
  return table.status === "AVAILABLE" && availableOpenSources.length > 0;
}

interface TileLegendProps {
  t: ReturnType<typeof useTranslations<"FloorConsole">>;
  className?: string;
  showLabel?: boolean;
}

function TileLegend({ t, className, showLabel }: TileLegendProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground",
        className
      )}
    >
      {showLabel ? (
        <span className="font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {t("tilesLegendLabel")}
        </span>
      ) : null}
      {TABLE_TILE_LEGEND_STATES.map((state) => (
        <span key={state} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className={cn("size-2.5 shrink-0 rounded-full", getTileDotClasses(state))}
          />
          {getTileStatusLabel(t, state)}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <Clock aria-hidden className="size-3 shrink-0 text-orange-500" />
        {t("tablesFilter_stale")}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Bell aria-hidden className="size-3 shrink-0 text-primary" />
        {t("tilesLegendReady")}
      </span>
    </div>
  );
}

interface NoticeCardProps {
  title: string;
  description: string;
  actionHref: "/admin";
  actionLabel: string;
}

function NoticeCard({
  title,
  description,
  actionHref,
  actionLabel,
}: NoticeCardProps) {
  return (
    <Card variant="hero">
      <CardHeader>
        <CardTitle className="text-2xl">{title}</CardTitle>
        <CardDescription className="max-w-2xl leading-7">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link
          href={actionHref}
          className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/85"
        >
          {actionLabel}
        </Link>
      </CardContent>
    </Card>
  );
}

interface SessionDetailRowProps {
  label: string;
  value: string;
}

function SessionDetailRow({ label, value }: SessionDetailRowProps) {
  return (
    <div className="rounded-2xl border border-border/70 bg-background/55 px-4 py-3">
      <p className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 break-all font-mono text-sm text-foreground">{value}</p>
    </div>
  );
}

interface InlineErrorProps {
  title: string;
  description: string;
}

function InlineError({ title, description }: InlineErrorProps) {
  return (
    <InlineAlert tone="danger" className="rounded-4xl p-5 text-base">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-1 size-5 shrink-0" />
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-2 text-sm leading-7 text-foreground/80">{description}</p>
        </div>
      </div>
    </InlineAlert>
  );
}

interface TableQrCardProps {
  t: ReturnType<typeof useTranslations<"FloorConsole">>;
  table: FloorTable | null;
  onPrint: () => void;
}

export function TableQrCard({ t, table, onPrint }: TableQrCardProps) {
  const viewAsLock = useViewAsLock();
  const hidden = viewAsLock.locked || isRedactedValue(table?.qrToken);
  const qrUrl = useMemo(
    () => (table && !hidden ? buildTableQrUrl(table.qrToken) : ""),
    [table, hidden],
  );
  const { data: qrDataUrl } = useQuery({
    queryKey: ["floor", "qr-preview", qrUrl],
    enabled: Boolean(qrUrl),
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: () => renderTableQr(qrUrl, 480),
  });

  const copyQrUrl = async () => {
    if (!qrUrl) {
      return;
    }

    await navigator.clipboard.writeText(qrUrl);
  };

  const copyQrToken = async () => {
    if (!table?.qrToken) {
      return;
    }

    await navigator.clipboard.writeText(table.qrToken);
  };

  const downloadQr = async () => {
    if (!table || !qrUrl) {
      return;
    }

    try {
      const dataUrl = await renderTableQr(qrUrl, 1024);
      const anchor = document.createElement("a");
      anchor.href = dataUrl;
      anchor.download = qrFileName(table.code);
      anchor.click();
    } catch {
      toast.error(t("qrDownloadError"));
    }
  };

  return (
    <Card variant="hero">
      <CardHeader>
        <div className="flex items-center gap-2 text-primary">
          <QrCode className="size-4" />
          <p className="text-xs font-semibold uppercase tracking-[0.22em]">
            {t("qrEyebrow")}
          </p>
        </div>
        <CardTitle className="text-2xl">{t("qrTitle")}</CardTitle>
        <CardDescription className="leading-7">
          {t("qrDescription")}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {table ? (
          <div className="grid min-w-0 gap-5">
            {hidden ? null : (
              <div className="mx-auto w-full max-w-[240px] rounded-4xl border border-primary/12 bg-primary/8 p-4">
                {qrDataUrl ? (
                  <Image
                    src={qrDataUrl}
                    alt={t("qrAlt", { table: table.name })}
                    width={240}
                    height={240}
                    unoptimized
                    className="mx-auto aspect-square w-full rounded-2xl bg-white object-contain p-1"
                  />
                ) : (
                  <Skeleton className="aspect-square w-full rounded-2xl">
                    <span className="sr-only">{t("qrGenerating")}</span>
                  </Skeleton>
                )}
              </div>
            )}

            <div className="min-w-0 space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{table.code}</Badge>
                  <Badge variant="secondary">{table.name}</Badge>
                </div>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  {t(hidden ? "qrHiddenInSupport" : "qrHelper")}
                </p>
              </div>

              {hidden ? null : (
                <>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      className="min-h-11"
                      onClick={() => {
                        void downloadQr();
                      }}
                      disabled={!qrUrl}
                    >
                      <Download className="size-4" />
                      {t("qrDownload")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
                      onClick={onPrint}
                      disabled={!qrUrl}
                    >
                      <Printer className="size-4" />
                      {t("qrPrint")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
                      onClick={() => {
                        void copyQrUrl().then(() => toast.success(t("qrUrlCopied")));
                      }}
                      disabled={!qrUrl}
                    >
                      <Copy className="size-4" />
                      {t("copyUrl")}
                    </Button>
                  </div>

                  <details className="rounded-2xl border border-border/70 bg-background/40 p-3">
                    <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                      {t("qrTechDetails")}
                    </summary>
                    <div className="mt-3 space-y-3">
                      <SessionDetailRow label={t("qrTokenLabel")} value={table.qrToken} />
                      <SessionDetailRow label={t("qrUrlLabel")} value={qrUrl || t("qrGenerating")} />
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 rounded-full"
                        onClick={() => {
                          void copyQrToken().then(() => toast.success(t("qrTokenCopied")));
                        }}
                        disabled={!table.qrToken}
                      >
                        <Copy className="size-4" />
                        {t("copyToken")}
                      </Button>
                    </div>
                  </details>
                </>
              )}
            </div>
          </div>
        ) : (
          <EmptyState description={t("qrEmpty")} />
        )}
      </CardContent>
    </Card>
  );
}

interface BillSummaryProps {
  bill: CurrentBill | undefined;
  billError: unknown;
  canPay: boolean;
  canPrint: boolean;
  token: string;
  branchId: string;
  isLoadingBill: boolean;
  locale: string;
  onPayClick: () => void;
  t: ReturnType<typeof useTranslations<"FloorConsole">>;
}

export function BillSummary({
  bill,
  billError,
  canPay,
  canPrint,
  token,
  branchId,
  isLoadingBill,
  locale,
  onPayClick,
  t,
}: BillSummaryProps) {
  const viewAsLock = useViewAsLock();

  return (
    <div className="space-y-3">
      {isLoadingBill ? <Skeleton className="h-28 w-full rounded-[1.25rem]" /> : null}

      {bill ? (
        <div className="space-y-3 rounded-[1.25rem] border border-border/70 bg-background/55 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-primary">
              <Wallet className="size-4" />
              <p className="text-xs font-semibold uppercase tracking-[0.22em]">
                {t("billingEyebrow")}
              </p>
            </div>
            <Badge
              className={cn(
                "border-0",
                bill.status === "PAID"
                  ? "bg-sky-500/12 text-sky-700 dark:text-sky-300"
                  : "bg-primary/12 text-primary",
              )}
            >
              {t.has(`billStatus_${bill.status}`) ? t(`billStatus_${bill.status}`) : bill.status}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {t("billRemaining")}
              </p>
              <p className="mt-1 font-heading text-2xl tabular-nums">
                {formatMoney(bill.remainingAmount, "CLP")}
              </p>
            </div>
            <div>
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {t("billTotal")}
              </p>
              <p className="mt-1 font-heading text-2xl tabular-nums">
                {formatMoney(bill.totalAmount, "CLP")}
              </p>
            </div>
          </div>

          {Number(bill.discountAmount ?? 0) > 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("billDiscount")}: - {formatMoney(bill.discountAmount ?? 0, "CLP")}
            </p>
          ) : null}

          <p className="text-xs text-muted-foreground">
            {t("billOpenedAt")}: {formatDateTime(locale, bill.openedAt)}
          </p>

          {canPay && bill.status !== "PAID" && Number(bill.remainingAmount) > 0 ? (
            <Button
              type="button"
              className="min-h-11 w-full rounded-full"
              title={viewAsLock.title}
              disabled={viewAsLock.locked}
              onClick={onPayClick}
            >
              <Wallet className="size-4" />
              {t("chargeAction")}
            </Button>
          ) : null}

          {canPrint && !viewAsLock.locked ? (
            <BillPrintButtons
              token={token}
              branchId={branchId}
              billId={bill.billId}
              status={bill.status}
              hasPayments={Number(bill.totalAmount) - Number(bill.remainingAmount) > 0}
              show="both"
            />
          ) : null}

          {viewAsLock.locked ? (
            <TerminalChargesBlock token={token} branchId={branchId} billId={bill.billId} />
          ) : null}
        </div>
      ) : null}

      {billError ? (
        <InlineError
          title={t("billingErrorTitle")}
          description={
            apiErrorMessage(billError, t("billingErrorDescription"))
          }
        />
      ) : null}
    </div>
  );
}

interface BillAndCloseCardProps {
  bill: CurrentBill | undefined;
  canAbandon: boolean;
  canSplitBill: boolean;
  canDiscount: boolean;
  closeForm: ReturnType<typeof useForm<CloseSessionFormValues>>;
  hasActiveSession: boolean;
  isClosing: boolean;
  isSettled: boolean;
  onAbandonClick: () => void;
  onSplitBillClick: () => void;
  onDiscountClick: () => void;
  transferActions?: ReactNode;
  onSubmit: (values: CloseSessionFormValues) => void;
  t: ReturnType<typeof useTranslations<"FloorConsole">>;
}

function BillAndCloseCard({
  bill,
  canAbandon,
  canSplitBill,
  canDiscount,
  closeForm,
  hasActiveSession,
  isClosing,
  isSettled,
  onAbandonClick,
  onSplitBillClick,
  onDiscountClick,
  transferActions,
  onSubmit,
  t,
}: BillAndCloseCardProps) {
  const viewAsLock = useViewAsLock();
  return (
    <div className="space-y-4">
      {bill && canDiscount && bill.status !== "PAID" ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          onClick={onDiscountClick}
        >
          <Tag className="size-4" />
          {t("discountAction")}
        </Button>
      ) : null}

      {bill?.activeSplit && Number(bill.remainingAmount) > 0 ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-foreground"
        >
          <SplitSquareHorizontal className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="space-y-1">
            <p className="font-medium">
              {t(
                bill.activeSplit.createdBySource === "DINER"
                  ? "splitBannerDiner"
                  : "splitBannerStaff",
                {
                  paid: bill.activeSplit.paidCount,
                  total: bill.activeSplit.participantCount,
                }
              )}
            </p>
            <p className="text-xs text-muted-foreground">{t("splitBannerHint")}</p>
          </div>
        </div>
      ) : null}

      {bill && canSplitBill && Number(bill.remainingAmount) > 0 ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          onClick={onSplitBillClick}
        >
          {bill.activeSplit ? (
            <SplitSquareHorizontal className="size-4" />
          ) : (
            <Wallet className="size-4" />
          )}
          {t(bill.activeSplit ? "splitViewAction" : "splitAction")}
        </Button>
      ) : null}

      {hasActiveSession ? transferActions : null}

      {hasActiveSession ? (
        <form
          onSubmit={closeForm.handleSubmit(onSubmit)}
          className="grid gap-4 rounded-3xl border border-border/70 bg-background/50 p-4"
        >
          <div className="flex items-center gap-2 text-primary">
            <CheckCircle2 className="size-4" />
            <p className="text-xs font-semibold uppercase tracking-[0.22em]">
              {t("closeEyebrow")}
            </p>
          </div>

          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-muted-foreground">
              {t("closeReasonToggle")}
            </summary>
            <FieldGroup>
              <FieldLabel htmlFor="close-reason">{t("closeReasonLabel")}</FieldLabel>
              <TextInput
                id="close-reason"
                placeholder={t("closeReasonPlaceholder")}
                disabled={isClosing}
                {...closeForm.register("closeReason")}
              />
            </FieldGroup>
          </details>
          <FieldHint>
            {isSettled ? t("closeHintAllowed") : t("closeHintBlocked")}
          </FieldHint>

          <Button
            type="submit"
            title={viewAsLock.title}
            size="lg"
            disabled={!bill || !isSettled || isClosing || viewAsLock.locked}
          >
            {isClosing ? (
              <>
                <Spinner />
                {t("closeSubmitting")}
              </>
            ) : (
              t("closeSubmit")
            )}
          </Button>

          {canAbandon && bill?.status !== "PAID" ? (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={onAbandonClick}
            >
              <AlertCircle className="size-4" />
              {t("abandonAction")}
            </Button>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}

interface TableDetailSheetProps {
  accessToken: string;
  branchId: string;
  table: FloorTable;
  session: { tableSessionId: string; openedAt: string; guestCount: number | null } | undefined;
  sessionSource: TableSessionOpenedBy | undefined;
  activeSessionId: string;
  isSessionFetching: boolean;
  isSessionError: boolean;
  sessionError: unknown;
  orders: OrderResponse[];
  isOrdersLoading: boolean;
  canAddOrder: boolean;
  canDeliver: boolean;
  partialDeliveryEnabled: boolean;
  canOpenTable: boolean;
  onOpenTable: () => void;
  onDeliverOrder: (orderId: string, stationTicketId?: string) => void;
  isDelivering: boolean;
  deliveringOrderId: string | undefined;
  deliveringStationTicketId: string | null;
  onAddOrderClick: () => void;
  canCancelOrder: boolean;
  canCancelInProduction: boolean;
  cancellingOrderId: string | undefined;
  onCancelOrder: (order: OrderResponse) => void;
  bill: CurrentBill | undefined;
  billError: unknown;
  canAbandon: boolean;
  canSplitBill: boolean;
  canDiscount: boolean;
  canPay: boolean;
  canPrint: boolean;
  canManageQr: boolean;
  onQrPrintClick: () => void;
  isTableAssignmentEnabled: boolean;
  canReassignAnyone: boolean;
  currentUserId: string;
  assignedStaffUserId: string | null;
  assignedStaffName?: string | null;
  assignableStaffOptions: { staffUserId: string; name: string }[];
  isStaffListLoading: boolean;
  isAssigning: boolean;
  onAssign: (staffUserId?: string) => void | Promise<void>;
  closeForm: ReturnType<typeof useForm<CloseSessionFormValues>>;
  isClosing: boolean;
  isLoadingBill: boolean;
  isSettled: boolean;
  locale: string;
  onAbandonClick: () => void;
  onSplitBillClick: () => void;
  onDiscountClick: () => void;
  transferActions?: ReactNode;
  onPayClick: () => void;
  onCloseSubmit: (values: CloseSessionFormValues) => void;
  onRefresh: () => void;
  onClose: () => void;
  t: ReturnType<typeof useTranslations<"FloorConsole">>;
}

function TableDetailSheet({
  accessToken,
  branchId,
  table,
  session,
  sessionSource,
  activeSessionId,
  isSessionFetching,
  isSessionError,
  sessionError,
  orders,
  isOrdersLoading,
  canAddOrder,
  canDeliver,
  partialDeliveryEnabled,
  canOpenTable,
  onOpenTable,
  onDeliverOrder,
  isDelivering,
  deliveringOrderId,
  deliveringStationTicketId,
  onAddOrderClick,
  canCancelOrder,
  canCancelInProduction,
  cancellingOrderId,
  onCancelOrder,
  bill,
  billError,
  canAbandon,
  canSplitBill,
  canDiscount,
  canPay,
  canPrint,
  canManageQr,
  onQrPrintClick,
  isTableAssignmentEnabled,
  canReassignAnyone,
  currentUserId,
  assignedStaffUserId,
  assignedStaffName,
  assignableStaffOptions,
  isStaffListLoading,
  isAssigning,
  onAssign,
  closeForm,
  isClosing,
  isLoadingBill,
  isSettled,
  locale,
  onAbandonClick,
  onSplitBillClick,
  onDiscountClick,
  transferActions,
  onPayClick,
  onCloseSubmit,
  onRefresh,
  onClose,
  t,
}: TableDetailSheetProps) {
  const hasActiveSession = Boolean(table.currentSession);
  const guestCount = session?.guestCount ?? table.currentSession?.guestCount ?? null;
  const qrBlock = canManageQr ? (
    <details className="rounded-2xl border border-border/70 bg-background/40 p-3">
      <summary className="min-h-11 cursor-pointer text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        {t("qrEyebrow")}
      </summary>
      <div className="mt-3">
        <TableQrCard t={t} table={table} onPrint={onQrPrintClick} />
      </div>
    </details>
  ) : null;

  return (
    <BottomSheet onClose={onClose} labelledBy="table-detail-sheet-title">
      <div className="flex items-center gap-2 text-primary">
        <Sparkles className="size-4" />
        <p className="text-xs font-semibold uppercase tracking-[0.22em]">
          {hasActiveSession
            ? t("sessionEyebrow")
            : table.status === "AVAILABLE"
              ? t("sessionEyebrowFree")
              : t("tableEyebrow")}
        </p>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Badge variant="outline">{table.code}</Badge>
        {table.currentSession ? (
          <Badge variant={SESSION_STATUS_TONE[table.currentSession.status]}>
            {t(`sessionStatus_${table.currentSession.status}`)}
          </Badge>
        ) : (
          <Badge variant={table.status === "OCCUPIED" ? "info" : statusTone(table.status)}>
            {t(`tableStatus_${table.status}`)}
          </Badge>
        )}
      </div>

      <h2 id="table-detail-sheet-title" className="mt-2 text-2xl font-semibold">
        {table.name}
      </h2>
      <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
        <Users className="size-3.5" />
        {t("tableCapacity", { capacity: table.capacity })}
      </p>

      {!hasActiveSession ? (
        <div className="mt-4 space-y-4">
          {table.status === "AVAILABLE" ? (
            <p className="text-sm leading-7 text-muted-foreground">{t("sessionEmpty")}</p>
          ) : null}
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={!canOpenTable}
            onClick={onOpenTable}
          >
            <DoorOpen className="size-4" />
            {t("openAction")}
          </Button>
          {qrBlock}
        </div>
      ) : (
        <div className="mt-4 space-y-5">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span>
              {t("sessionSource")}:{" "}
              {t(
                sessionSource === "CASHIER"
                  ? "sourceCashier"
                  : sessionSource === "QR"
                    ? "sourceQr"
                    : "sourceWaiter",
              )}
            </span>
            <span>
              {t("sessionOpenedAt")}: {formatDateTime(locale, session?.openedAt ?? table.currentSession!.openedAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" />
              {guestCount === null
                ? t("guestCountMissing")
                : t("guestCountValue", { count: guestCount })}
            </span>
          </div>

          {isTableAssignmentEnabled ? (
            <TableAssignmentRow
              canReassignAnyone={canReassignAnyone}
              currentUserId={currentUserId}
              assignedStaffUserId={assignedStaffUserId}
              assignedStaffName={assignedStaffName}
              assignableStaffOptions={assignableStaffOptions}
              isStaffListLoading={isStaffListLoading}
              isAssigning={isAssigning}
              onAssign={onAssign}
            />
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" className="min-h-11 pointer-fine:min-h-0" disabled={isSessionFetching} onClick={onRefresh}>
              {isSessionFetching ? <Spinner /> : <RefreshCcw className="size-3.5" />}
              {t("sessionRefresh")}
            </Button>
            {canAddOrder && activeSessionId && bill?.status !== "PAID" ? (
              <Button type="button" size="sm" className="min-h-11 pointer-fine:min-h-0" onClick={onAddOrderClick}>
                <Plus className="size-3.5" />
                {t("addOrderAction")}
              </Button>
            ) : null}
          </div>

          {isSessionError ? (
            <p className="text-sm text-destructive">
              {apiErrorMessage(sessionError, t("sessionError"))}
            </p>
          ) : null}

          <BillSummary
            bill={bill}
            billError={billError}
            canPay={canPay}
            canPrint={canPrint}
            token={accessToken}
            branchId={branchId}
            isLoadingBill={isLoadingBill}
            locale={locale}
            onPayClick={onPayClick}
            t={t}
          />

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              {t("ordersTitle")}
            </p>

            {isOrdersLoading ? (
              <Skeleton className="h-20 w-full rounded-2xl" />
            ) : null}

            {!isOrdersLoading && orders.length === 0 ? (
              <EmptyState description={t("ordersEmpty")} />
            ) : null}

            <ul className="space-y-3">
              {orders.map((order, orderIndex) => {
                const orderIsReady = order.status === "READY";
                const isDeliveringThis = isDelivering && deliveringOrderId === order.orderId;
                const orderInProduction = ["IN_PREPARATION", "PARTIALLY_READY", "READY"].includes(
                  order.status,
                );
                const orderCancellable =
                  canCancelOrder &&
                  order.status !== "DELIVERED" &&
                  order.status !== "CANCELLED" &&
                  (!orderInProduction || canCancelInProduction);
                const isCancellingThis = cancellingOrderId === order.orderId;

                return (
                  <li
                    key={order.orderId}
                    className="rounded-2xl border border-border/70 bg-background/60 p-3.5"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="font-semibold">
                        {t("orderNumber", { number: orderIndex + 1 })} ·{" "}
                        {formatTime(locale, order.submittedAt ?? order.createdAt)}
                      </span>
                      <span
                        className={cn(
                          "font-semibold tabular-nums text-foreground",
                          order.status === "CANCELLED" && "line-through opacity-60",
                        )}
                      >
                        {formatMoney(order.orderTotalAmount, "CLP")}
                      </span>
                    </div>
                    <ul className="space-y-1 text-sm">
                      {order.items.map((item) => (
                        <li key={item.orderItemId} className="flex items-start justify-between gap-2">
                          <span>
                            <span className="font-semibold tabular-nums">{item.quantity}×</span>{" "}
                            {item.name}
                            {item.modifiers.length > 0 ? (
                              <span className="block pl-4 text-xs font-medium text-primary">
                                {formatModifierLines(item.modifiers).join(", ")}
                              </span>
                            ) : null}
                            {item.notes ? (
                              <span className="block pl-4 text-xs italic text-muted-foreground">
                                {item.notes}
                              </span>
                            ) : null}
                          </span>
                          <Badge variant={ITEM_STATUS_TONE[item.status] ?? "neutral"} className="shrink-0">
                            {t(`itemStatus_${item.status}`)}
                          </Badge>
                        </li>
                      ))}
                    </ul>

                    {order.notes ? (
                      <p className="mt-2 rounded-xl bg-muted/60 px-3 py-1.5 text-xs italic text-muted-foreground">
                        {order.notes}
                      </p>
                    ) : null}

                    {canDeliver && orderIsReady ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="mt-3 w-full"
                        disabled={isDeliveringThis}
                        onClick={() => onDeliverOrder(order.orderId)}
                      >
                        {isDeliveringThis ? <Spinner /> : <CheckCheck className="size-3.5" />}
                        {t("deliverAction")}
                      </Button>
                    ) : null}

                    {canDeliver && partialDeliveryEnabled ? (
                      <StationDeliverActions
                        order={order}
                        pendingTicketId={
                          isDeliveringThis ? deliveringStationTicketId : null
                        }
                        onDeliver={(stationTicketId) =>
                          onDeliverOrder(order.orderId, stationTicketId)
                        }
                      />
                    ) : null}
                    {orderCancellable ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="mt-2 min-h-11 w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                        disabled={isCancellingThis}
                        onClick={() => onCancelOrder(order)}
                      >
                        {isCancellingThis ? <Spinner /> : <Ban className="size-3.5" />}
                        {t("cancelOrderAction")}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>

          {qrBlock}

          <BillAndCloseCard
            bill={bill}
            canAbandon={canAbandon}
            canSplitBill={canSplitBill}
            canDiscount={canDiscount}
            closeForm={closeForm}
            hasActiveSession={hasActiveSession}
            isClosing={isClosing}
            isSettled={isSettled}
            onAbandonClick={onAbandonClick}
            onSplitBillClick={onSplitBillClick}
            onDiscountClick={onDiscountClick}
            transferActions={transferActions}
            onSubmit={onCloseSubmit}
            t={t}
          />
        </div>
      )}
    </BottomSheet>
  );
}
