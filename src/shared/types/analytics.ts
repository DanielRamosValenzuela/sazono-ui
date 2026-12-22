export type RestaurantStatus = "ACTIVE" | "INACTIVE";

export type RestaurantSummary = {
  restaurantId: string;
  name: string;
  legalName: string | null;
  slug: string;
  branchQuota: number;
  status: RestaurantStatus;
  country: string;
  currency: string;
  timezone: string;
  defaultLanguage: string;
  createdAt: string;
  branchCount: number;
  staffCount: number;
  contactPhone?: string | null;
};

export type RestaurantBranchSummary = {
  branchId: string;
  name: string;
  address: string | null;
  status: "ACTIVE" | "INACTIVE";
};

export type RestaurantStaffResetEmail = {
  status: "PENDING" | "SENT" | "FAILED";
  attempts: number;
  createdAt: string;
  sentAt: string | null;
};

export type RestaurantStaffPushDevice = {
  platform: string;
  soundEnabled: boolean;
  lastSeenAt: string;
};

export type RestaurantStaffMember = {
  staffUserId: string;
  email: string | null;
  firstName: string;
  lastName: string;
  status: "INVITED" | "ACTIVE" | "DISABLED";
  branchRoles: {
    branchId: string;
    branchName: string;
    role: string;
  }[];
  isRestaurantOwner?: boolean;
  hasPin?: boolean;
  pinLockedUntil?: string | null;
  approvalPinLockedUntil?: string | null;
  emailLoginLockedSeconds?: number;
  lastActiveAt?: string | null;
  lastResetEmail?: RestaurantStaffResetEmail | null;
  resetRequestsLastHour?: number;
  pushDevices?: RestaurantStaffPushDevice[];
};

export type RestaurantPlatformFee = {
  platformFeeBps: number;
  platformFeeNextMonth: string;
  platformFeeScheduledBps: number | null;
};

export type RestaurantDetail = {
  restaurantId: string;
  name: string;
  legalName: string | null;
  taxId?: string | null;
  contactPhone?: string | null;
  businessActivity?: string | null;
  legalAddress?: string | null;
  legalCommune?: string | null;
  legalCity?: string | null;
  economicActivityCode?: number | null;
  slug: string;
  branchQuota: number;
  platformFeeBps?: number;
  platformFeeNextMonth?: string;
  platformFeeScheduledBps?: number | null;
  branchCount?: number;
  status: RestaurantStatus;
  country: string;
  currency: string;
  timezone: string;
  defaultLanguage: string;
  createdAt: string;
  branches: RestaurantBranchSummary[];
  staff: RestaurantStaffMember[];
};

export type UpdateRestaurantRequest = {
  name?: string;
  legalName?: string | null;
  country?: string;
  taxId?: string | null;
  contactPhone?: string | null;
  businessActivity?: string | null;
  legalAddress?: string | null;
  legalCommune?: string | null;
  legalCity?: string | null;
  economicActivityCode?: number | null;
  slug?: string;
  branchQuota?: number;
  defaultLanguage?: string;
  timezone?: string;
  currency?: string;
  status?: RestaurantStatus;
};

export type MonthlyPaymentsPoint = {
  month: string;
  amount: string;
  count: number;
};

export type TopRestaurant = {
  restaurantId: string;
  name: string;
  amount: string;
  count: number;
};

export type PlatformMetrics = {
  totals: {
    restaurants: number;
    activeRestaurants: number;
    branches: number;
    staffUsers: number;
    paymentsAmount: string;
    paymentsCount: number;
    lastClosedMonthPeriod?: string;
    lastClosedMonthFee?: string;
    pendingStatementsCount?: number;
    newLeadsCount?: number;
  };
  monthlyPayments: MonthlyPaymentsPoint[];
  topRestaurants: TopRestaurant[];
};

export type DailyPaymentsPoint = {
  date: string;
  amount: string;
  count: number;
  refunded?: string;
};

export type OrdersByStatusPoint = {
  status: string;
  count: number;
};

export type TopItemPoint = {
  name: string;
  quantity: number;
  amount: string;
};

export type BranchAnalyticsSummary = {
  branchId: string;
  totalTables: number;
  occupiedTables: number;
  openSessions: number;
  todayRevenue: string;
  todayRefunded?: string;
  todayPaymentsCount: number;
  averageTicket: string;
  dailySeries: DailyPaymentsPoint[];
  ordersByStatus: OrdersByStatusPoint[];
  topItems: TopItemPoint[];
};

export const ATTENTION_KINDS = [
  "TAX_DOCUMENTS_FAILED",
  "PRINTERS_OFFLINE",
  "TERMINAL_CHARGES_UNKNOWN",
  "PAYMENT_ACCOUNT_ERROR",
  "STALE_TABLES",
  "UNAVAILABLE_MENU_ITEMS",
] as const;

export type AttentionKind = (typeof ATTENTION_KINDS)[number];

export type AttentionItem = {
  kind: string;
  count: number;
  samples?: string[];
};

export type BranchAttention = {
  items: AttentionItem[];
};

export type RestaurantAttention = {
  branches: { branchId: string; name: string; items: AttentionItem[] }[];
  lastOrderAt: string | null;
  lastPaidAt: string | null;
};

export type RestaurantActivityChange = {
  field: string;
  before: string | number | null;
  after: string | number | null;
};

export type RestaurantActivityItem = {
  id: string;
  createdAt: string;
  operatorFirstName: string | null;
  changes: RestaurantActivityChange[];
};

export type RestaurantActivity = {
  items: RestaurantActivityItem[];
};

export type RestaurantFeeStatus = "ISSUED" | "PAID" | "WAIVED" | "VOID";

export type RestaurantFeeSummaryItem = {
  period: string;
  netSales: string;
  carryOver: string;
  feeBps: number;
  feeAmount: string;
  status: RestaurantFeeStatus;
};

export type RestaurantFeeSummary = {
  items: RestaurantFeeSummaryItem[];
};

export type BranchAnalyticsRange = {
  from: string;
  to: string;
};
