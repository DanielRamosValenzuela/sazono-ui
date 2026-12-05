import type {
  CardCheckoutFields,
  QrPaymentConfigOption,
} from "@/shared/types/payments";
import type { BillSplitSummary } from "@/shared/types/qr-split";

export type BillStatus = "OPEN" | "PARTIALLY_PAID" | "PAID";

export interface CurrentBill {
  billId: string;
  tableSessionId: string;
  branchId: string;
  status: BillStatus;
  subtotalAmount: string;
  taxAmount: string;
  discountAmount?: string;
  consumptionAmount?: string;
  tipAmount: string;
  totalAmount: string;
  remainingAmount: string;
  openedAt: string;
  closedAt: string | null;
  closeReason: string | null;
  activeSplit?: BillSplitSummary | null;
}

export type BillSplitMode = "BY_AMOUNT" | "BY_ITEM";

export type BillSplitStatus = "OPEN" | "PARTIALLY_PAID" | "PAID" | "CANCELLED";

export type BillSplitParticipantStatus =
  | "PENDING"
  | "PARTIALLY_PAID"
  | "PAID"
  | "FAILED"
  | "CANCELLED";

export interface BillSplitParticipant {
  participantId: string;
  participantToken: string;
  displayName: string | null;
  allocatedAmount: string;
  paidAmount: string;
  status: BillSplitParticipantStatus;
}

export interface BillSplit {
  billSplitId: string;
  billId: string;
  splitMode: BillSplitMode;
  status: BillSplitStatus;
  createdBySource?: "DINER" | "STAFF";
  participants: BillSplitParticipant[];
}

export interface CreateBillSplitParticipantRequest {
  displayName?: string;
  amount: string;
}

export interface CreateBillSplitRequest {
  participants: CreateBillSplitParticipantRequest[];
}

export interface BillSplitParticipantDetail {
  participantId: string;
  displayName: string | null;
  allocatedAmount: string;
  paidAmount: string;
  status: BillSplitParticipantStatus;
  currency: string;
  billStatus: string;
  restaurantName?: string | null;
  branchName?: string | null;
  tableLabel?: string | null;
  billTotal?: string | null;
  groupPaidAmount?: string | null;
  payableAmount?: string;
  outOfSync?: boolean;
  tipDefaultPercent?: number;
  tipPresets?: number[];
  paidAt?: string | null;
  tipAmount?: string;
  paymentReference?: string | null;
  receiptCode?: string | null;
  splitMode?: BillSplitMode;
  items?: { description: string; quantity: number; amount: string }[];
  options: QrPaymentConfigOption[];
}

export interface PayBillSplitParticipantRequest extends CardCheckoutFields {
  tipAmount?: string;
}

export interface BranchOpenBill {
  tableId: string;
  tableCode: string;
  tableName: string;
  tableSessionId: string;
  sessionStatus: string;
  sessionOpenedAt: string;
  billId: string;
  discountAmount?: string;
  totalAmount: string;
  remainingAmount: string;
  isCounter: boolean;
  ticketNumber: number | null;
  customerLabel: string | null;
  activeSplit?: BillSplitSummary | null;
}
