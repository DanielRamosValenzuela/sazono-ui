import type { MenuSummary } from "@/shared/types/menu";

export type ImportIssueParams = Record<string, string | number>;

export interface ImportIssue {
  code: string;
  message: string;
  path?: string;
  row?: number;
  column?: string;
  params?: ImportIssueParams;
}

export type ImportStationResolutionKind =
  | "MATCHED"
  | "CREATE"
  | "FALLBACK"
  | "MISSING";

export interface ImportStationResolution {
  name: string;
  resolution: ImportStationResolutionKind;
  targetStationId: string | null;
  itemCount: number;
}

export interface ImportSummary {
  categories: number;
  items: number;
  modifierGroupsCreated: number;
  modifierGroupsReused: number;
  optionsCreated: number;
  translations: number;
  imagesKept: number;
  imagesDropped: number;
  itemsWithoutStation: number;
  stations: ImportStationResolution[];
}

export interface ImportReport {
  valid: boolean;
  format: "json" | "csv";
  menuName: string;
  summary: ImportSummary;
  errors: ImportIssue[];
  warnings: ImportIssue[];
  totalErrors: number;
  totalWarnings: number;
  truncated: boolean;
}

export interface ImportMenuResponse extends ImportReport {
  menu: MenuSummary;
}

export interface ImportOptions {
  createMissingStations: boolean;
  defaultStationId: string;
}

export interface ImportMenuInput {
  file: File;
  branchId: string;
  name?: string;
  createMissingStations: boolean;
  defaultStationId?: string;
}

export interface CopyMenuRequest {
  targetBranchId: string;
  name?: string;
  createMissingStations?: boolean;
  defaultStationId?: string;
}

export type MenuExportFormat = "json" | "csv";
