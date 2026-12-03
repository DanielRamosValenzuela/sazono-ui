import type { BranchRole } from "@/shared/types/auth";

export type AuditLogEntry = {
  auditLogId: string;
  createdAt: string;
  action: string;
  entityType: string;
  entityId: string;
  actorStaffUserId: string | null;
  actorName: string | null;
  actorRole: BranchRole | null;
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
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
};
