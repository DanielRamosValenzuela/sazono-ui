import type { BranchRole } from "@/shared/types/auth";

export type TipScope = "UNASSIGNED" | "ALL";
export type TipSplitMethod = "EQUAL" | "PERCENT";
export type TipAgreementStatus = "PENDING" | "ACTIVE" | "ENDED";
export type TipSettlementKind = "OWN" | "POOL";
export type TipSettlementMethod = "CASH_DRAWER" | "CASH_OUTSIDE" | "TRANSFER";
export type TipAgreementDecision = "accept" | "reject" | "withdraw";

export interface TipBucket {
  amount: string;
  payments: number;
  refundedAfterDelivery: string;
  oldestNonCashAt: string | null;
  dueDate: string | null;
  overdue: boolean;
}

export interface TipPaymentDetail {
  paymentId: string;
  paidAt: string | null;
  method: string | null;
  totalPaid: string;
  consumption: string;
  tip: string;
  refundedTip: string;
}

export type TipPendingPayment = TipPaymentDetail & { pending: string };

export interface TipAgreementMember {
  staffUserId: string;
  name: string | null;
  percent: string | null;
  acceptedAt: string | null;
}

export interface TipAgreement {
  id: string;
  version: number;
  scope: TipScope;
  splitMethod: TipSplitMethod;
  status: TipAgreementStatus;
  createdAt: string;
  createdByName: string | null;
  activatedAt: string | null;
  endedAt: string | null;
  endedByName: string | null;
  members: TipAgreementMember[];
}

export type TipPool = TipBucket & { agreement: TipAgreement };

export type TipPerson = TipBucket & {
  staffUserId: string;
  name: string | null;
};

export interface TipOverview {
  asOf: string;
  country: string;
  currency: string;
  tipZoneAttribution: boolean;
  people: TipPerson[];
  pools: TipPool[];
  unassigned: TipBucket;
}

export interface TipSettlementLine {
  id: string;
  staffUserId: string;
  name: string | null;
  amount: string;
  acknowledgedAt: string | null;
}

export interface TipSettlement {
  id: string;
  kind: TipSettlementKind;
  method: TipSettlementMethod;
  total: string;
  note: string | null;
  createdAt: string;
  createdByName: string | null;
  voidedAt: string | null;
  voidedByName: string | null;
  voidReason: string | null;
  agreementVersion: number | null;
  paymentCount: number;
  lines: TipSettlementLine[];
}

export type TipSettlementDetail = TipSettlement & {
  payments: (TipPaymentDetail & { covered: string })[];
};

export interface TipSettlementPage {
  settlements: TipSettlement[];
  nextBefore: string | null;
}

export interface TipCandidate {
  staffUserId: string;
  name: string | null;
  roles: BranchRole[];
}

export interface TipAgreementsOverview {
  tipZoneAttribution: boolean;
  active: TipAgreement | null;
  pending: TipAgreement | null;
  history: TipAgreement[];
  candidates: TipCandidate[];
}

export interface TipDelivery {
  lineId: string;
  settlementId: string;
  kind: TipSettlementKind;
  method: TipSettlementMethod;
  amount: string;
  settlementTotal: string;
  note: string | null;
  createdAt: string;
  deliveredByName: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  acknowledgedAt: string | null;
  participants: { staffUserId: string; name: string | null; amount: string }[];
}

export type TipDeliveryDetail = TipDelivery & {
  payments: (TipPaymentDetail & { covered: string; share: string })[];
};

export interface MyTipsOverview {
  staffUserId: string;
  currency: string;
  own: TipBucket & { pendingPayments: TipPendingPayment[] };
  pools: (TipPool & { servedPayments: TipPendingPayment[] })[];
  agreements: { active: TipAgreement | null; pending: TipAgreement | null };
  deliveries: TipDelivery[];
  nextBefore: string | null;
}

export interface SettleTipsRequest {
  method: TipSettlementMethod;
  paidUpTo: string;
  expectedAmount: string;
  note?: string;
}

export interface ProposeTipAgreementRequest {
  scope: TipScope;
  splitMethod: TipSplitMethod;
  members: { staffUserId: string; percent?: number }[];
}
