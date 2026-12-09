"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Download, FileUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import {
  isTransferUnavailable,
  menuTransferApi,
} from "@/shared/api/menu-transfer-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import type {
  ImportOptions,
  MenuExportFormat,
} from "@/shared/types/menu-transfer";
import type { MenuSummary } from "@/shared/types/menu";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { TabBar, tabId } from "@/shared/ui/tab-bar";
import { downloadBlob } from "@/widgets/reports/ui/download-blob";
import { MenuTransferReview } from "./menu-transfer-review";
import { EmptyHint } from "./studio-primitives";
import { useTransferFlow } from "./use-transfer-flow";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

const MAX_FILE_BYTES = 1048576;
const NAME_MAX_LENGTH = 120;
const PANEL_ID = "menu-transfer-panel";
const ID_PREFIX = "menu-transfer";

type TransferTab = "export" | "import" | "copy";

export type TransferBranch = {
  branchId: string;
  branchName: string;
};

export type TransferDone = {
  kind: "import" | "copy";
  menuId: string;
  menuName: string;
  branchId: string;
  branchName: string;
};

type MenuTransferDialogProps = {
  onClose: () => void;
  accessToken: string;
  menus: MenuSummary[];
  selectedMenuId: string;
  branchId: string;
  branches: TransferBranch[];
  onDone: (done: TransferDone) => void;
};

function fileSlug(name: string) {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");

  return slug || "carta";
}

function formatBytes(bytes: number) {
  return bytes < 1024
    ? `${bytes} B`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function useMenuLabel() {
  const t = useTranslations("MenuStudio");

  return (menu: MenuSummary) =>
    `${menu.name} · ${t(`menuStatus_${menu.status}`)}`;
}

function ExportPanel({
  accessToken,
  menus,
  selectedMenuId,
  onBusyChange,
}: {
  accessToken: string;
  menus: MenuSummary[];
  selectedMenuId: string;
  onBusyChange: (key: TransferTab, busy: boolean) => void;
}) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("MenuStudio");
  const menuLabel = useMenuLabel();
  const isNative = Capacitor.isNativePlatform();
  const [menuId, setMenuId] = useState(
    menus.some((menu) => menu.menuId === selectedMenuId)
      ? selectedMenuId
      : (menus[0]?.menuId ?? "")
  );
  const [pending, setPending] = useState<MenuExportFormat | null>(null);

  useEffect(() => {
    onBusyChange("export", pending !== null);
  }, [pending, onBusyChange]);

  const download = async (format: MenuExportFormat) => {
    const menu = menus.find((entry) => entry.menuId === menuId);

    if (!menu || pending) {
      return;
    }

    setPending(format);

    try {
      const blob = await menuTransferApi.exportMenu(accessToken, menu.menuId, format);
      downloadBlob(blob, `carta-${fileSlug(menu.name)}-v${menu.version}.${format}`);
      toast.success(t("transferExportSuccess"));
    } catch (error) {
      toast.error(
        isTransferUnavailable(error)
          ? t("transferUnavailable")
          : apiErrorMessage(error, t("transferExportError"))
      );
    } finally {
      setPending(null);
    }
  };

  const disabled = isNative || !menuId || pending !== null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <FieldGroup>
        <FieldLabel htmlFor="menu-transfer-export-menu">
          {t("transferExportMenuLabel")}
        </FieldLabel>
        <SelectInput
          id="menu-transfer-export-menu"
          value={menuId}
          disabled={pending !== null}
          onChange={(event) => setMenuId(event.target.value)}
        >
          {menus.map((menu) => (
            <option key={menu.menuId} value={menu.menuId}>
              {menuLabel(menu)}
            </option>
          ))}
        </SelectInput>
      </FieldGroup>

      <div className="flex flex-col gap-2 sm:flex-row">
        {(["json", "csv"] as const).map((format) => (
          <Button
            key={format}
            type="button"
            variant={format === "json" ? "default" : "outline"}
            size="lg"
            className="sm:flex-1"
            title={viewAsLock.exportTitle}
            disabled={disabled || viewAsLock.locked}
            onClick={() => void download(format)}
          >
            {pending === format ? <Spinner /> : <Download />}
            {format === "json" ? t("transferExportJson") : t("transferExportCsv")}
          </Button>
        ))}
      </div>

      <FieldHint>
        {isNative ? t("transferExportNativeHint") : t("transferExportHint")}
      </FieldHint>
    </div>
  );
}

function useStationOptions() {
  const [options, setOptions] = useState<ImportOptions>({
    createMissingStations: false,
    defaultStationId: "",
  });

  return {
    options,
    setCreateMissingStations: (value: boolean) =>
      setOptions((current) => ({ ...current, createMissingStations: value })),
    setDefaultStationId: (value: string) =>
      setOptions((current) => ({ ...current, defaultStationId: value })),
    optionsKey: `${options.createMissingStations}|${options.defaultStationId}`,
  };
}

function BranchSelect({
  id,
  value,
  branches,
  disabled,
  onChange,
}: {
  id: string;
  value: string;
  branches: TransferBranch[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("MenuStudio");

  return (
    <FieldGroup>
      <FieldLabel htmlFor={id}>{t("transferTargetBranchLabel")}</FieldLabel>
      <SelectInput
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {branches.map((branch) => (
          <option key={branch.branchId} value={branch.branchId}>
            {branch.branchName}
          </option>
        ))}
      </SelectInput>
    </FieldGroup>
  );
}

function ImportPanel({
  accessToken,
  branchId,
  branches,
  onBusyChange,
  onDone,
  onUncertain,
}: {
  accessToken: string;
  branchId: string;
  branches: TransferBranch[];
  onBusyChange: (key: TransferTab, busy: boolean) => void;
  onDone: (done: TransferDone) => void;
  onUncertain: () => void;
}) {
  const t = useTranslations("MenuStudio");
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [targetBranchId, setTargetBranchId] = useState(
    branches.some((branch) => branch.branchId === branchId)
      ? branchId
      : (branches[0]?.branchId ?? "")
  );
  const stationOptions = useStationOptions();
  const { options } = stationOptions;

  const trimmedName = name.trim();
  const inputKey = [
    file ? `${file.name}:${file.size}:${file.lastModified}` : "",
    trimmedName,
    targetBranchId,
    stationOptions.optionsKey,
  ].join("|");

  const buildInput = () => ({
    file: file!,
    branchId: targetBranchId,
    name: trimmedName || undefined,
    createMissingStations: options.createMissingStations,
    defaultStationId: options.defaultStationId || undefined,
  });

  const flow = useTransferFlow({
    inputKey,
    canRun: Boolean(file) && Boolean(targetBranchId),
    runPreview: () => menuTransferApi.previewImport(accessToken, buildInput()),
    runCommit: () => menuTransferApi.importMenu(accessToken, buildInput()),
    onUncertain,
    onCommitted: (response) =>
      onDone({
        kind: "import",
        menuId: response.menu.menuId,
        menuName: response.menu.name,
        branchId: targetBranchId,
        branchName:
          branches.find((branch) => branch.branchId === targetBranchId)
            ?.branchName ?? "",
      }),
  });

  useEffect(() => {
    onBusyChange("import", flow.isBusy);
  }, [flow.isBusy, onBusyChange]);

  const pickFile = (picked: File | undefined) => {
    if (!picked) {
      return;
    }

    if (!/\.(json|csv)$/i.test(picked.name)) {
      toast.error(t("transferFileTypeInvalid"));
      return;
    }

    if (picked.size > MAX_FILE_BYTES) {
      toast.error(t("transferFileTooLarge"));
      return;
    }

    setFile(picked);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <FieldGroup>
        <FieldLabel htmlFor="menu-transfer-file-button">
          {t("transferFileLabel")}
        </FieldLabel>
        <input
          ref={inputRef}
          type="file"
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          accept=".json,.csv,application/json,text/csv,text/plain"
          onChange={(event) => {
            pickFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            id="menu-transfer-file-button"
            type="button"
            variant="outline"
            size="lg"
            disabled={flow.isBusy}
            onClick={() => inputRef.current?.click()}
          >
            <FileUp />
            {t("transferChooseFile")}
          </Button>
          <span className="min-w-0 [overflow-wrap:anywhere] text-sm text-muted-foreground" aria-live="polite">
            {file ? `${file.name} · ${formatBytes(file.size)}` : t("transferNoFile")}
          </span>
        </div>
      </FieldGroup>

      <FieldGroup>
        <FieldLabel htmlFor="menu-transfer-import-name">
          {t("transferNameLabel")}
        </FieldLabel>
        <TextInput
          id="menu-transfer-import-name"
          value={name}
          maxLength={NAME_MAX_LENGTH}
          disabled={flow.isBusy}
          onChange={(event) => setName(event.target.value)}
        />
      </FieldGroup>

      {branches.length > 1 ? (
        <BranchSelect
          id="menu-transfer-import-branch"
          value={targetBranchId}
          branches={branches}
          disabled={flow.isBusy}
          onChange={setTargetBranchId}
        />
      ) : null}

      <MenuTransferReview
        idPrefix="menu-transfer-import"
        accessToken={accessToken}
        targetBranchId={targetBranchId}
        report={flow.report}
        notice={flow.notice}
        isStale={flow.isStale}
        isPreviewing={flow.isPreviewing}
        isCommitting={flow.isCommitting}
        canRun={Boolean(file) && Boolean(targetBranchId)}
        canCommit={flow.canCommit}
        previewLabel={t("transferPreview")}
        commitLabel={t("transferImport")}
        committingLabel={t("transferImporting")}
        createMissingStations={options.createMissingStations}
        defaultStationId={options.defaultStationId}
        onCreateMissingStations={stationOptions.setCreateMissingStations}
        onDefaultStationId={stationOptions.setDefaultStationId}
        onPreview={flow.preview}
        onCommit={flow.commit}
      />
    </div>
  );
}

function CopyPanel({
  accessToken,
  menus,
  selectedMenuId,
  branchId,
  branches,
  onBusyChange,
  onDone,
  onUncertain,
}: {
  accessToken: string;
  menus: MenuSummary[];
  selectedMenuId: string;
  branchId: string;
  branches: TransferBranch[];
  onBusyChange: (key: TransferTab, busy: boolean) => void;
  onDone: (done: TransferDone) => void;
  onUncertain: () => void;
}) {
  const t = useTranslations("MenuStudio");
  const menuLabel = useMenuLabel();
  const targets = branches.filter((branch) => branch.branchId !== branchId);
  const [menuId, setMenuId] = useState(
    menus.some((menu) => menu.menuId === selectedMenuId)
      ? selectedMenuId
      : (menus[0]?.menuId ?? "")
  );
  const [name, setName] = useState("");
  const [targetBranchId, setTargetBranchId] = useState(targets[0]?.branchId ?? "");
  const stationOptions = useStationOptions();
  const { options } = stationOptions;

  const trimmedName = name.trim();
  const canRun = Boolean(menuId) && Boolean(targetBranchId);
  const inputKey = [
    menuId,
    trimmedName,
    targetBranchId,
    stationOptions.optionsKey,
  ].join("|");

  const buildRequest = () => ({
    targetBranchId,
    name: trimmedName || undefined,
    createMissingStations: options.createMissingStations,
    defaultStationId: options.defaultStationId || undefined,
  });

  const flow = useTransferFlow({
    inputKey,
    canRun,
    runPreview: () => menuTransferApi.previewCopy(accessToken, menuId, buildRequest()),
    runCommit: () =>
      menuTransferApi.copyMenuToBranch(accessToken, menuId, buildRequest()),
    onUncertain,
    onCommitted: (response) =>
      onDone({
        kind: "copy",
        menuId: response.menu.menuId,
        menuName: response.menu.name,
        branchId: targetBranchId,
        branchName:
          targets.find((branch) => branch.branchId === targetBranchId)
            ?.branchName ?? "",
      }),
  });

  useEffect(() => {
    onBusyChange("copy", flow.isBusy);
  }, [flow.isBusy, onBusyChange]);

  if (!targets.length) {
    return <EmptyHint>{t("transferCopyNoBranches")}</EmptyHint>;
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <h3 className="text-sm font-semibold">{t("transferCopyHeading")}</h3>

      <FieldGroup>
        <FieldLabel htmlFor="menu-transfer-copy-menu">
          {t("transferSourceMenuLabel")}
        </FieldLabel>
        <SelectInput
          id="menu-transfer-copy-menu"
          value={menuId}
          disabled={flow.isBusy}
          onChange={(event) => setMenuId(event.target.value)}
        >
          {menus.map((menu) => (
            <option key={menu.menuId} value={menu.menuId}>
              {menuLabel(menu)}
            </option>
          ))}
        </SelectInput>
      </FieldGroup>

      <BranchSelect
        id="menu-transfer-copy-branch"
        value={targetBranchId}
        branches={targets}
        disabled={flow.isBusy}
        onChange={setTargetBranchId}
      />

      <FieldGroup>
        <FieldLabel htmlFor="menu-transfer-copy-name">
          {t("transferNameLabel")}
        </FieldLabel>
        <TextInput
          id="menu-transfer-copy-name"
          value={name}
          maxLength={NAME_MAX_LENGTH}
          disabled={flow.isBusy}
          onChange={(event) => setName(event.target.value)}
        />
      </FieldGroup>

      <MenuTransferReview
        idPrefix="menu-transfer-copy"
        accessToken={accessToken}
        targetBranchId={targetBranchId}
        report={flow.report}
        notice={flow.notice}
        isStale={flow.isStale}
        isPreviewing={flow.isPreviewing}
        isCommitting={flow.isCommitting}
        canRun={canRun}
        canCommit={flow.canCommit}
        previewLabel={t("transferPreviewCopy")}
        commitLabel={t("transferCopy")}
        committingLabel={t("transferCopying")}
        createMissingStations={options.createMissingStations}
        defaultStationId={options.defaultStationId}
        onCreateMissingStations={stationOptions.setCreateMissingStations}
        onDefaultStationId={stationOptions.setDefaultStationId}
        onPreview={flow.preview}
        onCommit={flow.commit}
      />
    </div>
  );
}

export function MenuTransferDialog({
  onClose,
  accessToken,
  menus,
  selectedMenuId,
  branchId,
  branches,
  onDone,
  onUncertain,
}: MenuTransferDialogProps & { onUncertain: () => void }) {
  const t = useTranslations("MenuStudio");
  const [tab, setTab] = useState<TransferTab>("export");
  const [busy, setBusy] = useState<Record<TransferTab, boolean>>({
    export: false,
    import: false,
    copy: false,
  });
  const isBusy = busy.export || busy.import || busy.copy;
  const setBusyFor = useCallback((key: TransferTab, value: boolean) => {
    setBusy((current) =>
      current[key] === value ? current : { ...current, [key]: value }
    );
  }, []);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isBusy) {
          onClose();
        }
      }}
    >
      <DialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="pr-8">{t("transferTitle")}</DialogTitle>
          <DialogDescription>{t("transferDescription")}</DialogDescription>
        </DialogHeader>

        <TabBar
          idPrefix={ID_PREFIX}
          label={t("transferTabsLabel")}
          panelId={PANEL_ID}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "export", label: t("transferTabExport") },
            { id: "import", label: t("transferTabImport") },
            { id: "copy", label: t("transferTabCopy") },
          ]}
        />

        <div
          id={PANEL_ID}
          role="tabpanel"
          aria-labelledby={tabId(ID_PREFIX, tab)}
        >
          <div hidden={tab !== "export"}>
            <ExportPanel
              accessToken={accessToken}
              menus={menus}
              selectedMenuId={selectedMenuId}
              onBusyChange={setBusyFor}
            />
          </div>
          <div hidden={tab !== "import"}>
            <ImportPanel
              accessToken={accessToken}
              branchId={branchId}
              branches={branches}
              onBusyChange={setBusyFor}
              onDone={onDone}
              onUncertain={onUncertain}
            />
          </div>
          <div hidden={tab !== "copy"}>
            <CopyPanel
              accessToken={accessToken}
              menus={menus}
              selectedMenuId={selectedMenuId}
              branchId={branchId}
              branches={branches}
              onBusyChange={setBusyFor}
              onDone={onDone}
              onUncertain={onUncertain}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={isBusy}
            onClick={onClose}
          >
            {t("transferClose")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
