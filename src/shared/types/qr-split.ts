import type {
  BillSplitMode,
  BillSplitParticipantStatus,
  BillSplitStatus,
} from "@/shared/types/billing";

export type DinerSplitMode = "EQUAL" | "ITEMS";

export type BillSplitCreatedBySource = "DINER" | "STAFF";

export interface BillSplitSummary {
  billSplitId: string;
  status: "OPEN" | "PARTIALLY_PAID";
  splitMode: BillSplitMode;
  createdBySource: BillSplitCreatedBySource;
  participantCount: number;
  paidCount: number;
}

export interface DinerSplitItemSelection {
  billItemId: string;
  quantity: number;
}

export type CreateDinerBillSplitRequest =
  | {
      mode: "EQUAL";
      people: number;
      replaceActive?: boolean;
    }
  | {
      mode: "ITEMS";
      items: DinerSplitItemSelection[];
      replaceActive?: boolean;
    };

export interface DinerBillSplitParticipantItem {
  billItemId: string;
  description: string;
  quantity: number;
  amount: string;
}

export interface DinerBillSplitParticipant {
  participantId: string;
  participantToken: string | null;
  displayName: string | null;
  allocatedAmount: string;
  paidAmount: string;
  status: BillSplitParticipantStatus;
  items: DinerBillSplitParticipantItem[];
}

export interface DinerBillSplit {
  billSplitId: string;
  billId: string;
  splitMode: BillSplitMode;
  status: BillSplitStatus;
  createdBySource: BillSplitCreatedBySource;
  billRemainingAmount: string;
  participants: DinerBillSplitParticipant[];
}

export interface QrBillItem {
  billItemId: string;
  description: string;
  quantity: number;
  availableQuantity: number;
  amountByQuantity: string[];
}

export interface QrBillItems {
  billId: string | null;
  billRemainingAmount: string;
  items: QrBillItem[];
}
