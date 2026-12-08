export type SettingType =
  | "email"
  | "emailList"
  | "text"
  | "url"
  | "integer"
  | "boolean";

export type SettingSource = "db" | "env" | "default";

export type SettingValue = string | number | boolean | string[] | null;

export type SettingConstraints = {
  maxItems?: number;
  min?: number;
  max?: number;
  maxLength?: number;
  httpsOnly?: boolean;
};

export type SettingItem = {
  key: string;
  group: string;
  type: SettingType;
  labelEs: string;
  labelEn: string;
  descriptionEs: string;
  descriptionEn: string;
  value: SettingValue;
  source: SettingSource;
  dbValue: SettingValue;
  envValue: SettingValue;
  defaultValue: SettingValue;
  version: number;
  updatedAt: string | null;
  updatedBy: { platformAdminId: string; name: string } | null;
  public: boolean;
  sensitivity: "normal" | "high";
  requiresReason: boolean;
  constraints: SettingConstraints;
  invalidInDb: boolean;
};

export type SettingsList = {
  tableMissing: boolean;
  items: SettingItem[];
};

export type SettingChange = {
  key: string;
  expectedVersion: number;
  value?: unknown;
  reset?: true;
};

export type SettingsPatchRequest = {
  changes: SettingChange[];
  reason?: string;
};

export type SettingWarning = {
  key: string;
  code: string;
};

export type SettingsPatchResult = {
  items: SettingItem[];
  warnings: SettingWarning[];
};

export type SettingHistoryEntry = {
  id: string;
  key: string;
  action: "UPDATED" | "RESET";
  before: unknown;
  after: unknown;
  reason: string | null;
  actorName: string | null;
  createdAt: string;
};

export type SettingHistory = {
  items: SettingHistoryEntry[];
};

export type SystemCheckLevel = "ok" | "warning" | "off";

export type SystemCheck = {
  id: string;
  group: string;
  level: SystemCheckLevel;
  detail?: Record<string, string | number | boolean | null>;
};

export type SystemStatus = {
  generatedAt: string;
  nodeEnv: string;
  checks: SystemCheck[];
};
