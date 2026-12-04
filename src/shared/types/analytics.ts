export type RestaurantStatus = "ACTIVE" | "INACTIVE";

export type RestaurantSummary = {
  restaurantId: string;
  name: string;
  legalName: string | null;
  slug: string;
  branchQuota: number;
  status: RestaurantStatus;
  currency: string;
  timezone: string;
  defaultLanguage: string;
  createdAt: string;
  branchCount: number;
  staffCount: number;
};

export type RestaurantBranchSummary = {
  branchId: string;
  name: string;
  address: string | null;
  status: "ACTIVE" | "INACTIVE";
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
};

export type RestaurantDetail = {
  restaurantId: string;
  name: string;
  legalName: string | null;
  taxId?: string | null;
  businessActivity?: string | null;
  legalAddress?: string | null;
  legalCommune?: string | null;
  legalCity?: string | null;
  economicActivityCode?: number | null;
  slug: string;
  branchQuota: number;
  platformFeeBps?: number;
  branchCount?: number;
  status: RestaurantStatus;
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
  taxId?: string | null;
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

export type BranchAnalyticsRange = {
  from: string;
  to: string;
};
