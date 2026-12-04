import type { BillStatus } from "@/shared/types/billing";
import type {
  PreparationStationSummary,
  PreparationStationType,
} from "@/shared/types/menu";
import type { CardCheckoutFields } from "@/shared/types/payments";
import type { ManualPaymentMethod } from "@/shared/types/reports";
import type { BillSplitSummary } from "@/shared/types/qr-split";

export type OrderStatus =
  | "DRAFT"
  | "AWAITING_PAYMENT"
  | "PAYMENT_FAILED"
  | "CONFIRMED"
  | "ROUTED"
  | "IN_PREPARATION"
  | "PARTIALLY_READY"
  | "READY"
  | "DELIVERED"
  | "CANCELLED";

export type OrderItemStatus =
  | "PENDING"
  | "IN_PREPARATION"
  | "READY"
  | "DELIVERED"
  | "CANCELLED";

export type OrderSource = "QR" | "WAITER" | "MIXED";

export type PaymentPolicy = "PREPAID" | "POSTPAID";

export type StationTicketStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "READY"
  | "CANCELLED";

export type PaymentStatus =
  | "PENDING"
  | "AUTHORIZED"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
  | "CANCELLED";

export interface OrderItemModifierResponse {
  modifierOptionId: string | null;
  parentModifierOptionId?: string | null;
  depth?: number;
  path?: string[];
  name: string;
  priceDelta: string;
}

export interface OrderItemResponse {
  orderItemId: string;
  menuItemId: string | null;
  name: string;
  unitPrice: string;
  quantity: number;
  totalPrice: string;
  status: OrderItemStatus;
  notes: string | null;
  preparationStation: PreparationStationSummary;
  modifiers: OrderItemModifierResponse[];
}

export interface OrderStationTicketSummary {
  stationTicketId: string;
  preparationStationId: string;
  stationName: string;
  stationType: PreparationStationType;
  status: StationTicketStatus;
  sentAt: string | null;
}

export interface OrderResponse {
  orderId: string;
  tableSessionId: string;
  billId: string;
  branchId: string;
  source: OrderSource;
  paymentPolicy: PaymentPolicy;
  status: OrderStatus;
  notes: string | null;
  submittedAt: string | null;
  createdAt: string;
  orderTotalAmount: string;
  items: OrderItemResponse[];
  stationTickets: OrderStationTicketSummary[];
}

export type QrOrderItemResponse = Pick<
  OrderItemResponse,
  "orderItemId" | "name" | "quantity" | "unitPrice" | "totalPrice" | "status" | "modifiers"
>;

export type QrOrderResponse = Pick<
  OrderResponse,
  "orderId" | "status" | "orderTotalAmount" | "createdAt"
> & { items: QrOrderItemResponse[] };

export interface CreateOrderItemRequest {
  menuItemId: string;
  quantity: number;
  notes?: string;
  modifierOptionIds?: string[];
}

export interface BranchReadySummaryItem {
  tableSessionId: string;
  tableId: string;
  tableCode: string;
  openedByStaffUserId: string | null;
  assignedStaffUserId: string | null;
  readyUndeliveredCount: number;
  isCounter: boolean;
  ticketNumber: number | null;
  customerLabel: string | null;
}

export interface CreateQrOrderRequest {
  items: CreateOrderItemRequest[];
  notes?: string;
}

export interface CreateWaiterOrderRequest {
  tableSessionId: string;
  items: CreateOrderItemRequest[];
  notes?: string;
}

export interface PayQrOrderRequest extends CardCheckoutFields {
  tipAmount?: string;
}

export interface PayStaffBillRequest {
  amount: string;
  tipAmount?: string;
  paymentMethod?: ManualPaymentMethod;
}

export interface PayQrBillRequest extends CardCheckoutFields {
  amount: string;
  tipAmount?: string;
}

export interface PaymentBillSummary {
  billId: string;
  status: BillStatus;
  subtotalAmount: string;
  tipAmount: string;
  totalAmount: string;
  remainingAmount: string;
  splitBillEnabled?: boolean;
  activeSplit?: BillSplitSummary | null;
}

export interface PaidOrderSummary {
  orderId: string;
  status: OrderStatus;
}

export interface PaymentResult {
  paymentId: string;
  billId: string;
  amount: string;
  currency: string;
  provider: string;
  providerReference: string | null;
  status: PaymentStatus;
  paidAt: string | null;
  bill: PaymentBillSummary;
  order: PaidOrderSummary | null;
}

export type PaymentAttemptStatus =
  | "PENDING"
  | "FAILED"
  | "SUCCEEDED"
  | "CANCELLED";

export interface QrOrderPaymentStatusResponse {
  orderId: string;
  orderStatus: OrderStatus;
  attemptStatus: PaymentAttemptStatus | null;
  paymentStatus: PaymentStatus | null;
  providerReference: string | null;
  failureReason: string | null;
  updatedAt: string;
}
