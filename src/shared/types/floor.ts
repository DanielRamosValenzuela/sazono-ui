export type FloorTableStatus = "AVAILABLE" | "OCCUPIED" | "DISABLED";

export type TableSessionStatus =
  | "OPEN"
  | "PAYMENT_COMPLETED"
  | "CLOSED"
  | "ABANDONED";

export type TableSessionSource = "WAITER" | "CASHIER";

export type TableSessionOpenedBy = TableSessionSource | "QR";

export interface CurrentTableSessionSummary {
  tableSessionId: string;
  status: TableSessionStatus;
  openedBySource: TableSessionOpenedBy;
  openedAt: string;
  assignedStaffUserId: string | null;
  assignedStaffName?: string | null;
  guestCount: number | null;
}

export type TableAssistanceType = "WAITER" | "BILL";

export interface TableAssistanceRequest {
  type: TableAssistanceType;
  requestedAt: string;
}

export interface QrAssistanceResponse extends TableAssistanceRequest {
  alreadyRequested: boolean;
}

export interface FloorTable {
  tableId: string;
  branchId: string;
  code: string;
  name: string;
  capacity: number;
  status: FloorTableStatus;
  qrToken: string;
  currentSession: CurrentTableSessionSummary | null;
  zoneId: string | null;
  assistanceRequests?: TableAssistanceRequest[];
}

export interface CreateFloorTableRequest {
  branchId: string;
  code: string;
  name: string;
  capacity: number;
}

export interface UpdateFloorTableRequest {
  code?: string;
  name?: string;
  capacity?: number;
  status?: "AVAILABLE" | "DISABLED";
}

export interface OpenTableSessionRequest {
  tableId: string;
  openedBySource: TableSessionSource;
  guestCount: number;
}

export interface CloseTableSessionRequest {
  closeReason: string;
  force?: boolean;
}

export interface AbandonTableSessionRequest {
  closeReason: string;
}

export interface AssignTableSessionRequest {
  staffUserId?: string;
}

export interface TableSessionDetail {
  tableSessionId: string;
  tableId: string;
  branchId: string;
  status: TableSessionStatus;
  openedBySource: TableSessionOpenedBy;
  openedAt: string;
  closeReason: string | null;
  closedAt: string | null;
  assignedStaffUserId: string | null;
  assignedStaffName?: string | null;
  guestCount: number | null;
}

export interface MoveTableSessionRequest {
  targetTableId: string;
  expectedTableId?: string;
}

export interface MoveTableSessionResponse extends TableSessionDetail {
  previousTableId: string;
  moved: boolean;
}

export interface MergeTableSessionsRequest {
  targetTableSessionId: string;
}

export interface MergeTableSessionsResponse {
  merged: boolean;
  sourceTableSessionId: string;
  sourceTableId: string;
  targetTableSessionId: string;
  targetTableId: string;
  targetBillId: string;
  mergedOrderCount: number;
  mergedItemCount: number;
  mergedAmount: string;
  bill: {
    billId: string;
    status: string;
    totalAmount: string;
    remainingAmount: string;
  };
}

export interface TableZone {
  zoneId: string;
  branchId: string;
  name: string;
  tableIds: string[];
  staffUserIds: string[];
}

export interface CreateTableZoneRequest {
  branchId: string;
  name: string;
}

export interface RenameTableZoneRequest {
  name: string;
}

export interface SetTableZoneRequest {
  zoneId: string | null;
}

export interface SetZoneStaffRequest {
  staffUserIds: string[];
}

export interface BranchStaffMember {
  staffUserId: string;
  firstName: string;
  lastName: string;
}

export type CounterReadiness =
  | "EMPTY"
  | "WAITING"
  | "PREPARING"
  | "PARTIALLY_READY"
  | "READY"
  | "DELIVERED";

export interface OpenCounterSessionRequest {
  branchId: string;
  customerLabel?: string;
}

export interface RenameCounterSessionRequest {
  customerLabel: string;
}

export interface CounterSession {
  tableSessionId: string;
  tableId: string;
  branchId: string;
  billId: string | null;
  ticketNumber: number;
  customerLabel: string | null;
  status: TableSessionStatus;
  openedByStaffUserId: string | null;
  assignedStaffUserId: string | null;
  assignedStaffName?: string | null;
  openedAt: string;
}

export interface CounterSessionListItem {
  tableSessionId: string;
  billId: string | null;
  ticketNumber: number;
  customerLabel: string | null;
  status: TableSessionStatus;
  openedByStaffUserId: string | null;
  openedAt: string;
  bill: {
    status: string;
    discount?: string;
    total: string;
    paid: string;
    remaining: string;
  };
  orders: { orderId: string; status: string }[];
  readiness: CounterReadiness;
  readyAt?: string;
  activeTerminalChargeId?: string | null;
}

export type CounterBoardSection = "ready" | "active" | "done";

export interface CounterBoardCounts {
  total: number;
  ready: number;
  active: number;
  done: number;
}

export interface CounterBoardResponse {
  totalOpen: number;
  foodPending: number;
  counts: CounterBoardCounts;
  sections: Record<CounterBoardSection, CounterSessionListItem[]>;
}

export interface CounterBoardParams {
  branchId: string;
  mine: boolean;
  q: string;
  section?: CounterBoardSection;
  limit: number;
  doneLimit: number;
}
