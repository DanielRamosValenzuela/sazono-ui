"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { menusApi } from "@/shared/api/menus-api";
import {
  CheckboxRow,
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
} from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import type { ImportReport } from "@/shared/types/menu-transfer";
import { MenuTransferReport } from "./menu-transfer-report";
import type { TransferNotice } from "./use-transfer-flow";

type StationOptionsProps = {
  idPrefix: string;
  accessToken: string;
  targetBranchId: string;
  createMissingStations: boolean;
  defaultStationId: string;
  disabled: boolean;
  onCreateMissingStations: (value: boolean) => void;
  onDefaultStationId: (value: string) => void;
};

function StationOptions({
  idPrefix,
  accessToken,
  targetBranchId,
  createMissingStations,
  defaultStationId,
  disabled,
  onCreateMissingStations,
  onDefaultStationId,
}: StationOptionsProps) {
  const t = useTranslations("MenuStudio");
  const { data, isLoading } = useQuery({
    queryKey: ["menus", "stations", targetBranchId],
    enabled: Boolean(targetBranchId),
    retry: false,
    queryFn: () => menusApi.listPreparationStations(accessToken, targetBranchId),
  });
  const activeStations = (data ?? []).filter(
    (station) => station.status === "ACTIVE"
  );
  const selectId = `${idPrefix}-fallback-station`;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <CheckboxRow>
        <input
          type="checkbox"
          className="size-4 shrink-0 accent-primary"
          checked={createMissingStations}
          disabled={disabled}
          aria-describedby={`${idPrefix}-create-hint`}
          onChange={(event) => onCreateMissingStations(event.target.checked)}
        />
        <span>{t("transferCreateStations")}</span>
      </CheckboxRow>
      <FieldHint id={`${idPrefix}-create-hint`} className="-mt-1">
        {t("transferCreateStationsHint")}
      </FieldHint>

      <FieldGroup>
        <FieldLabel htmlFor={selectId}>{t("transferFallbackStation")}</FieldLabel>
        {isLoading ? (
          <Skeleton className="h-11 w-full rounded-xl" />
        ) : (
          <SelectInput
            id={selectId}
            value={defaultStationId}
            disabled={disabled}
            onChange={(event) => onDefaultStationId(event.target.value)}
          >
            <option value="">{t("transferFallbackNone")}</option>
            {activeStations.map((station) => (
              <option
                key={station.preparationStationId}
                value={station.preparationStationId}
              >
                {station.name}
              </option>
            ))}
          </SelectInput>
        )}
      </FieldGroup>
    </div>
  );
}

type TransferReviewProps = {
  idPrefix: string;
  accessToken: string;
  targetBranchId: string;
  report: ImportReport | null;
  notice: TransferNotice | null;
  isStale: boolean;
  isPreviewing: boolean;
  isCommitting: boolean;
  canRun: boolean;
  canCommit: boolean;
  previewLabel: string;
  commitLabel: string;
  committingLabel: string;
  createMissingStations: boolean;
  defaultStationId: string;
  onCreateMissingStations: (value: boolean) => void;
  onDefaultStationId: (value: string) => void;
  onPreview: () => void;
  onCommit: () => void;
};

export function MenuTransferReview({
  idPrefix,
  accessToken,
  targetBranchId,
  report,
  notice,
  isStale,
  isPreviewing,
  isCommitting,
  canRun,
  canCommit,
  previewLabel,
  commitLabel,
  committingLabel,
  createMissingStations,
  defaultStationId,
  onCreateMissingStations,
  onDefaultStationId,
  onPreview,
  onCommit,
}: TransferReviewProps) {
  const t = useTranslations("MenuStudio");
  const isBusy = isPreviewing || isCommitting;
  const needsStationOptions =
    report !== null &&
    (report.summary.itemsWithoutStation > 0 ||
      report.summary.stations.some(
        (station) => station.resolution !== "MATCHED"
      ));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {notice ? (
        <InlineAlert
          tone={notice.tone}
          role={notice.tone === "danger" ? "alert" : "status"}
        >
          <p>{notice.text}</p>
          {notice.hint ? <p className="mt-1 text-xs">{notice.hint}</p> : null}
        </InlineAlert>
      ) : null}

      {report ? (
        <div className={isStale ? "opacity-60" : undefined}>
          <MenuTransferReport report={report} />
        </div>
      ) : null}

      {report && isStale ? (
        <FieldHint role="status">{t("transferOptionsChanged")}</FieldHint>
      ) : null}

      {needsStationOptions && report ? (
        <StationOptions
          idPrefix={idPrefix}
          accessToken={accessToken}
          targetBranchId={targetBranchId}
          createMissingStations={createMissingStations}
          defaultStationId={defaultStationId}
          disabled={isBusy}
          onCreateMissingStations={onCreateMissingStations}
          onDefaultStationId={onDefaultStationId}
        />
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="sm:flex-1"
          disabled={!canRun || isBusy}
          onClick={onPreview}
        >
          {isPreviewing ? <Spinner /> : null}
          {isPreviewing ? t("transferPreviewing") : previewLabel}
        </Button>
        <Button
          type="button"
          size="lg"
          className="sm:flex-1"
          disabled={!canCommit || isBusy}
          onClick={onCommit}
        >
          {isCommitting ? <Spinner /> : null}
          {isCommitting ? committingLabel : commitLabel}
        </Button>
      </div>
    </div>
  );
}
