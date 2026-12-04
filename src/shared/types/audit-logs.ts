import type { BranchRole } from "@/shared/types/auth";

export type AuditLogActorKind = "STAFF" | "PLATFORM" | "SYSTEM";

export type AuditLogBill = {
  number: number | null;
  tableName: string | null;
  isCounter: boolean;
  ticketNumber: number | null;
};

export type AuditLogEntry = {
  auditLogId: string;
  createdAt: string;
  action: string;
  entityType: string;
  entityId: string;
  actorStaffUserId: string | null;
  actorName: string | null;
  actorRole: BranchRole | null;
  actorKind?: AuditLogActorKind;
  bill?: AuditLogBill | null;
  reason: string | null;
  before: unknown;
  after: unknown;
};

export type AuditLogsPage = {
  items: AuditLogEntry[];
  nextCursor: string | null;
};

export type AuditLogsFilters = {
  action?: string;
  actorStaffUserId?: string;
  source?: AuditLogActorKind;
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
};
