export type StatusTone =
  | "success"
  | "warning"
  | "info"
  | "neutral"
  | "destructive";

const STATUS_TONES: Record<string, StatusTone> = {
  ACTIVE: "success",
  AVAILABLE: "success",
  CONNECTED: "success",
  DELIVERED: "neutral",
  ISSUED: "success",
  PAID: "success",
  PRINTED: "success",
  PUBLISHED: "success",
  READY: "success",
  SUCCEEDED: "success",
  DRAFT: "warning",
  PAUSED: "warning",
  PENDING: "warning",
  WAITING: "warning",
  CLAIMED: "info",
  IN_PROGRESS: "info",
  PARTIALLY_READY: "info",
  PREPARING: "info",
  FAILED: "destructive",
  OVERDUE: "destructive",
  REJECTED: "destructive",
  REQUIRES_MANUAL_REVIEW: "destructive",
  VOID: "destructive",
  ARCHIVED: "neutral",
  PARTIALLY_PAID: "info",
  IN_PREPARATION: "info",
  CANCELLED: "neutral",
  DISABLED: "neutral",
  EMPTY: "neutral",
  INACTIVE: "neutral",
  WAIVED: "neutral",
};

export function statusTone(status: string): StatusTone {
  return STATUS_TONES[status] ?? "neutral";
}
