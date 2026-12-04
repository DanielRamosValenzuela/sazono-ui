import type { AttentionKind } from "./analytics";
import type { KpiBlock, KpiDelta, KpiKey, SalesByMethodRow } from "./reports";

export const CONSOLIDATED_PERIODS = [
  "today",
  "yesterday",
  "last7",
  "last30",
  "thisMonth",
  "lastMonth",
] as const;

export type ConsolidatedPeriod = (typeof CONSOLIDATED_PERIODS)[number];

export type ConsolidatedDelta = Record<KpiKey, KpiDelta | null>;

export interface ConsolidatedBranchRow {
  branchId: string;
  name: string;
  from: string;
  to: string;
  businessDayStartHour: number;
  current: KpiBlock;
  previous: KpiBlock | null;
  delta: ConsolidatedDelta | null;
  methods: SalesByMethodRow[];
  shareOfNet: number;
}

export interface ConsolidatedDailyPoint {
  date: string;
  netSales: string;
  bills: number;
}

export interface ConsolidatedSummary {
  period: string;
  from: string;
  to: string;
  timeZone: string;
  windowsDiffer: boolean;
  coversAllBranches: boolean;
  previousRange: { from: string; to: string } | null;
  branches: ConsolidatedBranchRow[];
  totals: {
    current: KpiBlock;
    previous: KpiBlock | null;
    delta: ConsolidatedDelta | null;
    methods: SalesByMethodRow[];
    daily: ConsolidatedDailyPoint[];
  };
  highlights: {
    bestBranchId: string | null;
    worstBranchId: string | null;
  };
}

export interface ConsolidatedStatusBranch {
  branchId: string;
  name: string;
  openSessions: number;
  occupiedTables: number;
  totalTables: number;
  attention: {
    total: number;
    items: { kind: AttentionKind; count: number }[];
  };
}

export interface ConsolidatedStatus {
  generatedAt: string;
  coversAllBranches: boolean;
  paymentAccountErrors: number;
  branches: ConsolidatedStatusBranch[];
  totals: {
    openSessions: number;
    occupiedTables: number;
    totalTables: number;
    attentionTotal: number;
  };
}

export type ConsolidatedSummaryParams = {
  period?: ConsolidatedPeriod;
  from?: string;
  to?: string;
  branchIds?: string;
  compare?: boolean;
};
