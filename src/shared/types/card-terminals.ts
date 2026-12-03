export type CardTerminalAdapter = "SIMULATED" | "MERCADO_PAGO_POINT";

export type CardTerminal = {
  id: string;
  branchId: string;
  name: string;
  adapter: CardTerminalAdapter;
  externalId: string | null;
  config: Record<string, unknown>;
  active: boolean;
};

export type CardTerminalInput = {
  name?: string;
  adapter?: CardTerminalAdapter;
  externalId?: string;
  config?: Record<string, unknown>;
  active?: boolean;
};

export type TerminalChargeStatus =
  | "PENDING"
  | "SENT"
  | "APPROVED"
  | "DECLINED"
  | "CANCELLED"
  | "EXPIRED"
  | "UNKNOWN";

export type TerminalCharge = {
  id: string;
  billId: string;
  terminalId: string;
  terminalName: string | null;
  status: TerminalChargeStatus;
  active: boolean;
  amount: string;
  tipAmount: string;
  totalAmount: string;
  currency: string;
  providerReference: string | null;
  authorizationCode: string | null;
  cardBrand: string | null;
  cardLast4: string | null;
  paymentMethod: "CREDIT_CARD" | "DEBIT_CARD" | null;
  failureReason: string | null;
  manualResolution: boolean;
  resolutionNote: string | null;
  paymentId: string | null;
  sentAt: string | null;
  expiresAt: string | null;
  completedAt: string | null;
  createdAt: string;
};

export type CreateTerminalChargeRequest = {
  billId: string;
  terminalId: string;
  amount: string;
  tipAmount?: string;
};

export type ResolveTerminalChargeRequest = (
  | { resolution: "NOT_CHARGED"; note?: string }
  | {
      resolution: "APPROVED";
      operationNumber: string;
      paymentMethod: "CREDIT_CARD" | "DEBIT_CARD";
      cardLast4?: string;
      note?: string;
    }
) & { approverStaffUserId?: string; approverPin?: string };

export interface TerminalResolveApprover {
  staffUserId: string;
  name: string;
}
