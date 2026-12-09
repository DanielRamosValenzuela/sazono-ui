export type PlatformAdminRole = "OWNER" | "SUPPORT";

export type PlatformAdminStatus = "INVITED" | "ACTIVE" | "DISABLED";

export type PlatformAdmin = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: PlatformAdminRole;
  status: PlatformAdminStatus;
  createdAt: string;
  isSelf: boolean;
};

export type PlatformAdminsList = {
  items: PlatformAdmin[];
};

export type CreatePlatformAdminRequest = {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  role?: "SUPPORT";
};

export type UpdatePlatformAdminRequest = {
  status?: "ACTIVE" | "DISABLED";
  role?: PlatformAdminRole;
};

export type SupportSessionStatus = "ACTIVE" | "ENDED" | "EXPIRED";

export type SupportSessionItem = {
  sessionId: string;
  restaurant: { id: string; name: string; slug: string };
  operator: { id: string; firstName: string; lastName: string };
  reason: string;
  startedAt: string;
  expiresAt: string;
  endedAt: string | null;
  status: SupportSessionStatus;
};

export type SupportSessionsList = {
  items: SupportSessionItem[];
};
