export type LoginProfileType = "platform_admin" | "staff";

export type BranchRole =
  | "ADMIN"
  | "SUPERVISOR"
  | "WAITER"
  | "KITCHEN"
  | "BAR"
  | "CASHIER";

export type StaffBranchRole = {
  branchId: string;
  branchName: string;
  role: BranchRole;
  branchStatus?: "ACTIVE" | "INACTIVE";
};

export type AuthenticatedProfile = {
  authIdentityId: string;
  profileType: LoginProfileType;
  profileId: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  phone?: string | null;
  restaurantId: string | null;
  restaurantSlug?: string | null;
  hasPin?: boolean;
  isRestaurantOwner?: boolean;
  platformRole?: "OWNER" | "SUPPORT";
  viewAs?: ViewAsInfo;
  branchRoles: StaffBranchRole[];
};

export type ViewAsInfo = {
  sessionId: string;
  restaurantName: string;
  operatorFirstName: string;
  expiresAt: string;
  readOnly: true;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: string;
  expiresAt?: string | null;
  user: AuthenticatedProfile;
};

export type LoginRequest = {
  email: string;
  password: string;
  profileType?: LoginProfileType;
  restaurantSlug?: string;
};

export type RestaurantBySlug = {
  name: string;
  isActive: boolean;
};

export type RestaurantSearchResult = {
  name: string;
  slug: string;
};
