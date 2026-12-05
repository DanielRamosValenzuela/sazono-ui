import { ApiError, apiDownload, apiRequest } from "@/shared/api/http-client";
import type {
  CopyMenuRequest,
  ImportMenuInput,
  ImportMenuResponse,
  ImportReport,
  MenuExportFormat,
} from "@/shared/types/menu-transfer";

const WRITE_TIMEOUT_MS = 65_000;

function buildImportForm(input: ImportMenuInput) {
  const form = new FormData();
  form.append("file", input.file);
  form.append("branchId", input.branchId);

  if (input.name) {
    form.append("name", input.name);
  }

  form.append("createMissingStations", input.createMissingStations ? "true" : "false");

  if (input.defaultStationId) {
    form.append("defaultStationId", input.defaultStationId);
  }

  return form;
}

function previewHeaders() {
  return { "Idempotency-Key": crypto.randomUUID() };
}

export function isTransferUnavailable(error: unknown) {
  return (
    error instanceof ApiError && error.status === 404 && error.code === "NOT_FOUND"
  );
}

export function readImportReport(error: unknown): ImportReport | null {
  if (!(error instanceof ApiError) || error.status !== 422) {
    return null;
  }

  const details = error.details;

  if (typeof details !== "object" || details === null || !("report" in details)) {
    return null;
  }

  const report = (details as { report: unknown }).report;

  if (
    typeof report !== "object" ||
    report === null ||
    typeof (report as ImportReport).valid !== "boolean" ||
    !Array.isArray((report as ImportReport).errors) ||
    !Array.isArray((report as ImportReport).warnings) ||
    typeof (report as ImportReport).summary !== "object" ||
    (report as ImportReport).summary === null
  ) {
    return null;
  }

  return report as ImportReport;
}

export const menuTransferApi = {
  exportMenu(token: string, menuId: string, format: MenuExportFormat) {
    return apiDownload(`/menus/${menuId}/export?format=${format}`, token);
  },
  previewImport(token: string, input: ImportMenuInput) {
    return apiRequest<ImportReport>("/menus/import/preview", {
      method: "POST",
      token,
      body: buildImportForm(input),
      headers: previewHeaders(),
    });
  },
  importMenu(token: string, input: ImportMenuInput) {
    return apiRequest<ImportMenuResponse>("/menus/import", {
      method: "POST",
      token,
      body: buildImportForm(input),
      timeoutMs: WRITE_TIMEOUT_MS,
    });
  },
  previewCopy(token: string, menuId: string, body: CopyMenuRequest) {
    return apiRequest<ImportReport>(`/menus/${menuId}/copy-to-branch/preview`, {
      method: "POST",
      token,
      body,
      headers: previewHeaders(),
    });
  },
  copyMenuToBranch(token: string, menuId: string, body: CopyMenuRequest) {
    return apiRequest<ImportMenuResponse>(`/menus/${menuId}/copy-to-branch`, {
      method: "POST",
      token,
      body,
      timeoutMs: WRITE_TIMEOUT_MS,
    });
  },
};
