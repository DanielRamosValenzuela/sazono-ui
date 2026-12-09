"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  ChefHat,
  CupSoda,
  Coffee,
  Cake,
  Boxes,
  Flame,
  Pencil,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/shared/lib/status-tone";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/shared/api/http-client";
import type {
  CreatePreparationStationRequest,
  PreparationStation,
  PreparationStationType,
  StationInUseDetails,
  UpdatePreparationStationRequest,
} from "@/shared/types/menu";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { EmptyHint, FieldError, textRules } from "./studio-primitives";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

const STATION_NAME_MAX_LENGTH = 80;

const STATION_TYPES: PreparationStationType[] = [
  "KITCHEN",
  "BAR",
  "DESSERT",
  "COFFEE",
  "OTHER",
];

const STATION_ICONS: Record<PreparationStationType, typeof ChefHat> = {
  KITCHEN: ChefHat,
  BAR: CupSoda,
  DESSERT: Cake,
  COFFEE: Coffee,
  OTHER: Boxes,
};

type StationFormValues = {
  name: string;
  stationType: PreparationStationType;
};

type StationsPanelProps = {
  branchId: string;
  stations: PreparationStation[];
  isLoading: boolean;
  isError: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  onCreate: (
    payload: CreatePreparationStationRequest,
    options?: { onSuccess?: () => void },
  ) => void;
  onUpdate: (
    preparationStationId: string,
    payload: UpdatePreparationStationRequest,
  ) => Promise<unknown>;
};

type InUsePrompt = {
  station: PreparationStation;
  count: number;
  items: string[];
};

function readInUse(error: unknown): Omit<InUsePrompt, "station"> | null {
  if (!(error instanceof ApiError) || error.status !== 409) {
    return null;
  }
  const details = error.details as Partial<StationInUseDetails> | null;
  if (!details || details.code !== "STATION_IN_USE") {
    return null;
  }
  return { count: details.count ?? 0, items: details.items ?? [] };
}

function StationEditForm({
  station,
  isUpdating,
  onSubmit,
  onCancel,
}: {
  station: PreparationStation;
  isUpdating: boolean;
  onSubmit: (values: StationFormValues) => void;
  onCancel: () => void;
}) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("MenuStudio");
  const form = useForm<StationFormValues>({
    defaultValues: { name: station.name, stationType: station.stationType },
  });
  const id = station.preparationStationId;

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="grid w-full gap-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]"
    >
      <FieldGroup>
        <FieldLabel htmlFor={`station-edit-name-${id}`}>
          {t("stationNameLabel")}
        </FieldLabel>
        <TextInput
          id={`station-edit-name-${id}`}
          disabled={isUpdating}
          maxLength={STATION_NAME_MAX_LENGTH}
          aria-invalid={Boolean(form.formState.errors.name)}
          aria-describedby={
            form.formState.errors.name ? `station-edit-name-error-${id}` : undefined
          }
          {...form.register(
            "name",
            textRules(
              t("fieldRequired"),
              t("fieldMaxLength", { max: STATION_NAME_MAX_LENGTH }),
              STATION_NAME_MAX_LENGTH,
            ),
          )}
        />
        <FieldError
          id={`station-edit-name-error-${id}`}
          message={form.formState.errors.name?.message}
        />
      </FieldGroup>
      <FieldGroup>
        <FieldLabel htmlFor={`station-edit-type-${id}`}>
          {t("stationTypeLabel")}
        </FieldLabel>
        <SelectInput
          id={`station-edit-type-${id}`}
          disabled={isUpdating}
          {...form.register("stationType")}
        >
          {STATION_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`stationType_${type}`)}
            </option>
          ))}
        </SelectInput>
      </FieldGroup>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button
          type="submit"
          title={viewAsLock.title}
          size="sm"
          className="min-h-11 pointer-fine:min-h-0"
          disabled={isUpdating || viewAsLock.locked}
        >
          {isUpdating ? <Spinner /> : null}
          {t("stationEditSave")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="min-h-11 pointer-fine:min-h-0"
          disabled={isUpdating}
          onClick={onCancel}
        >
          {t("categoryEditCancel")}
        </Button>
      </div>
    </form>
  );
}

export function StationsPanel({
  branchId,
  stations,
  isLoading,
  isError,
  isCreating,
  isUpdating,
  onCreate,
  onUpdate,
}: StationsPanelProps) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("MenuStudio");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [inUse, setInUse] = useState<InUsePrompt | null>(null);

  const runUpdate = async (
    station: PreparationStation,
    payload: UpdatePreparationStationRequest,
  ) => {
    setTogglingId(station.preparationStationId);
    try {
      await onUpdate(station.preparationStationId, payload);
      setInUse(null);
      setEditingId(null);
    } catch (error) {
      const usage = readInUse(error);
      if (usage && !payload.confirm) {
        setInUse({ station, ...usage });
      } else {
        toast.error(
          apiErrorMessage(error, t("stationUpdateError")),
        );
        setInUse(null);
      }
    } finally {
      setTogglingId(null);
    }
  };
  const form = useForm<StationFormValues>({
    defaultValues: {
      name: "",
      stationType: "KITCHEN",
    },
  });

  return (
    <Card variant="hero">
      <CardHeader>
        <div className="flex items-center gap-2 text-primary">
          <Flame className="size-4" />
          <p className="text-xs font-semibold uppercase tracking-[0.22em]">
            {t("stationsEyebrow")}
          </p>
        </div>
        <CardTitle className="text-2xl">{t("stationsTitle")}</CardTitle>
        <CardDescription className="leading-7">
          {t("stationsDescription")}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {isLoading ? (
          <div className="grid gap-3">
            <span className="sr-only">{t("stationsLoading")}</span>
            <Skeleton className="h-16 w-full rounded-3xl" />
            <Skeleton className="h-16 w-full rounded-3xl" />
            <Skeleton className="h-16 w-full rounded-3xl" />
          </div>
        ) : stations.length ? (
          <ul className="grid gap-3">
            {stations.map((station) => {
              const Icon = STATION_ICONS[station.stationType] ?? Boxes;

              return (
                <li
                  key={station.preparationStationId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[1.4rem] border border-border/70 bg-background/55 px-4 py-3"
                >
                  {editingId === station.preparationStationId ? (
                    <StationEditForm
                      station={station}
                      isUpdating={isUpdating}
                      onCancel={() => setEditingId(null)}
                      onSubmit={(values) =>
                        void runUpdate(station, {
                          name: values.name.trim(),
                          stationType: values.stationType,
                        })
                      }
                    />
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <Icon className="size-4" />
                        </span>
                        <div>
                          <p className="font-medium">{station.name}</p>
                          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                            {t(`stationType_${station.stationType}`)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={statusTone(station.status)}>
                          {t(`stationStatus_${station.status}`)}
                        </Badge>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="size-11"
                          aria-label={t("stationEditAction", { name: station.name })}
                          onClick={() => setEditingId(station.preparationStationId)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="min-h-11 sm:min-h-8"
                          disabled={togglingId === station.preparationStationId}
                          onClick={() =>
                            void runUpdate(station, {
                              status:
                                station.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                            })
                          }
                        >
                          {togglingId === station.preparationStationId ? (
                            <Spinner />
                          ) : null}
                          {station.status === "ACTIVE"
                            ? t("stationDeactivate")
                            : t("stationReactivate")}
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        ) : isError ? null : (
          <EmptyHint>{t("stationsEmpty")}</EmptyHint>
        )}

        <form
          onSubmit={form.handleSubmit((values) => {
            onCreate(
              {
                branchId,
                name: values.name.trim(),
                stationType: values.stationType,
              },
              {
                onSuccess: () =>
                  form.reset({ name: "", stationType: values.stationType }),
              },
            );
          })}
          noValidate
          className="grid gap-4 rounded-3xl border border-border/70 bg-background/50 p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            {t("stationCreateEyebrow")}
          </p>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
            <FieldGroup>
              <FieldLabel htmlFor="station-name">{t("stationNameLabel")}</FieldLabel>
              <TextInput
                id="station-name"
                placeholder={t("stationNamePlaceholder")}
                disabled={isCreating}
                maxLength={STATION_NAME_MAX_LENGTH}
                aria-invalid={Boolean(form.formState.errors.name)}
                aria-describedby={
                  form.formState.errors.name ? "station-name-error" : undefined
                }
                {...form.register(
                  "name",
                  textRules(
                    t("fieldRequired"),
                    t("fieldMaxLength", { max: STATION_NAME_MAX_LENGTH }),
                    STATION_NAME_MAX_LENGTH,
                  ),
                )}
              />
              <FieldError
                id="station-name-error"
                message={form.formState.errors.name?.message}
              />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="station-type">{t("stationTypeLabel")}</FieldLabel>
              <SelectInput
                id="station-type"
                disabled={isCreating}
                {...form.register("stationType")}
              >
                {STATION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`stationType_${type}`)}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>
          </div>

          <FieldHint>{t("stationCreateHint")}</FieldHint>

          <Button
            type="submit"
            title={viewAsLock.title}
            className="justify-self-start"
            disabled={isCreating || isError || viewAsLock.locked}
          >
            {isCreating ? (
              <>
                <Spinner />
                {t("stationCreateSubmitting")}
              </>
            ) : (
              t("stationCreateSubmit")
            )}
          </Button>
        </form>
      </CardContent>

      <ConfirmDialog
        open={Boolean(inUse)}
        onOpenChange={(open) => !open && setInUse(null)}
        tone="warning"
        title={t("stationInUseTitle")}
        description={t("stationInUseDescription")}
        impact={
          inUse
            ? t("stationInUseImpact", {
                name: inUse.station.name,
                count: inUse.count,
                items: inUse.items.join(", "),
              })
            : undefined
        }
        confirmLabel={t("stationDeactivate")}
        onConfirm={() =>
          inUse ? runUpdate(inUse.station, { status: "INACTIVE", confirm: true }) : undefined
        }
      />
    </Card>
  );
}
