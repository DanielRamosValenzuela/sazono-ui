import type { BranchRole } from "@/shared/types/auth";

export type BranchPulseTopic = "kitchen" | "floor" | "alerts";

export type BranchPulseResponse = {
  enabled: boolean;
  cursor: number;
  changed: BranchPulseTopic[];
};

export type StaffAlertSender = {
  staffUserId: string;
  name: string;
  role: BranchRole;
};

export type StaffAlert = {
  alertId: string;
  branchId: string;
  message: string;
  targetRoles: BranchRole[];
  createdAt: string;
  sender: StaffAlertSender;
  mine: boolean;
};

export type CreateStaffAlertRequest = {
  branchId: string;
  message: string;
  targetRoles: BranchRole[];
};
