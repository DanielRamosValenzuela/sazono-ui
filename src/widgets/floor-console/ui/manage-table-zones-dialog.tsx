"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { floorApi } from "@/shared/api/floor-api";
import type { FloorTable, TableZone } from "@/shared/types/floor";
import { CheckboxRow, FieldGroup, FieldLabel, TextInput } from "@/shared/ui/form-controls";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

type ManageTableZonesDialogProps = {
  accessToken: string;
  branchId: string;
  tables: FloorTable[];
  onClose: () => void;
};

export function ManageTableZonesDialog({
  accessToken,
  branchId,
  tables,
  onClose,
}: ManageTableZonesDialogProps) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("FloorConsole");
  const tc = useTranslations("ConfirmActions.floor.floor-zone-delete");
  const queryClient = useQueryClient();

  const [newZoneName, setNewZoneName] = useState("");
  const [expandedZoneId, setExpandedZoneId] = useState<string | null>(null);
  const [renamingZoneId, setRenamingZoneId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [confirmingDeleteZoneId, setConfirmingDeleteZoneId] = useState<string | null>(null);
  const [staffDraftByZoneId, setStaffDraftByZoneId] = useState<Record<string, string[]>>({});

  const invalidateZonesAndTables = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["floor", "zones", branchId] }),
      queryClient.invalidateQueries({ queryKey: ["floor", "tables"] }),
    ]);

  const zonesQuery = useQuery({
    queryKey: ["floor", "zones", branchId],
    queryFn: () => floorApi.listZones(accessToken, branchId),
  });

  const staffQuery = useQuery({
    queryKey: ["floor", "branch-staff", branchId],
    queryFn: () => floorApi.listBranchStaff(accessToken, branchId),
  });

  const zones = zonesQuery.data ?? [];
  const branchStaff = staffQuery.data ?? [];

  const isDuplicateName = (name: string, exceptZoneId?: string) => {
    const normalized = name.trim().toLowerCase();
    return (
      normalized !== "" &&
      zones.some(
        (zone) =>
          zone.zoneId !== exceptZoneId &&
          zone.name.trim().toLowerCase() === normalized
      )
    );
  };
  const createDuplicate = isDuplicateName(newZoneName);
  const renameDuplicate = renamingZoneId
    ? isDuplicateName(renameValue, renamingZoneId)
    : false;

  const createZoneMutation = useMutation({
    mutationFn: (name: string) => floorApi.createZone(accessToken, { branchId, name }),
    onSuccess: async () => {
      setNewZoneName("");
      await invalidateZonesAndTables();
      toast.success(t("zoneCreateSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("zoneCreateError")));
    },
  });

  const renameZoneMutation = useMutation({
    mutationFn: ({ zoneId, name }: { zoneId: string; name: string }) =>
      floorApi.renameZone(accessToken, zoneId, { name }),
    onSuccess: async () => {
      setRenamingZoneId(null);
      setRenameValue("");
      await invalidateZonesAndTables();
      toast.success(t("zoneRenameSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("zoneRenameError")));
    },
  });

  const deleteZoneMutation = useMutation({
    mutationFn: (zoneId: string) => floorApi.deleteZone(accessToken, zoneId),
    onSuccess: async (_result, zoneId) => {
      setConfirmingDeleteZoneId(null);
      setExpandedZoneId((current) => (current === zoneId ? null : current));
      await invalidateZonesAndTables();
      toast.success(t("zoneDeleteSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("zoneDeleteError")));
    },
  });

  const setTableZoneMutation = useMutation({
    mutationFn: ({
      tableId,
      zoneId,
    }: {
      tableId: string;
      zoneId: string | null;
      message: string;
    }) => floorApi.setTableZone(accessToken, tableId, { zoneId }),
    onSuccess: async (_result, { message }) => {
      await invalidateZonesAndTables();
      toast.success(message);
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("zoneTableUpdateError")));
    },
  });

  const setZoneStaffMutation = useMutation({
    mutationFn: ({ zoneId, staffUserIds }: { zoneId: string; staffUserIds: string[] }) =>
      floorApi.setZoneStaff(accessToken, zoneId, { staffUserIds }),
    onSuccess: async (_result, { zoneId }) => {
      setStaffDraftByZoneId((prev) => {
        const next = { ...prev };
        delete next[zoneId];
        return next;
      });
      await invalidateZonesAndTables();
      toast.success(t("zoneStaffUpdateSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("zoneStaffUpdateError")));
    },
  });

  const toggleTableInZone = (zone: TableZone, table: FloorTable, checked: boolean) => {
    const fromName =
      table.zoneId && table.zoneId !== zone.zoneId
        ? zones.find((item) => item.zoneId === table.zoneId)?.name
        : undefined;
    const message = !checked
      ? t("zoneTableUnassigned", { table: table.name })
      : fromName
        ? t("zoneTableMoved", { table: table.name, from: fromName, to: zone.name })
        : t("zoneTableAssigned", { table: table.name, to: zone.name });
    setTableZoneMutation.mutate({
      tableId: table.tableId,
      zoneId: checked ? zone.zoneId : null,
      message,
    });
  };

  const toggleStaffInZone = (zone: TableZone, staffUserId: string, checked: boolean) => {
    const current = staffDraftByZoneId[zone.zoneId] ?? zone.staffUserIds;
    const next = checked
      ? [...current, staffUserId]
      : current.filter((id) => id !== staffUserId);
    setStaffDraftByZoneId((prev) => ({ ...prev, [zone.zoneId]: next }));
  };

  const zoneNameById = new Map(zones.map((zone) => [zone.zoneId, zone.name]));
  const zoneToDelete = zones.find((zone) => zone.zoneId === confirmingDeleteZoneId);

  const isLoading = zonesQuery.isPending || staffQuery.isPending;

  return (
    <>
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl gap-5 overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("zoneManageAction")}</DialogTitle>
        </DialogHeader>

        <FieldGroup>
          <FieldLabel htmlFor="zone-create-name">{t("zoneCreateLabel")}</FieldLabel>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (newZoneName.trim() && !createDuplicate && !createZoneMutation.isPending) {
                createZoneMutation.mutate(newZoneName.trim());
              }
            }}
          >
            <TextInput
              id="zone-create-name"
              value={newZoneName}
              onChange={(event) => setNewZoneName(event.target.value)}
              aria-invalid={createDuplicate || undefined}
              aria-describedby={createDuplicate ? "zone-create-error" : undefined}
              className="flex-1"
            />
            <Button
              type="submit"
              title={viewAsLock.title}
              className="min-h-11"
              disabled={(!newZoneName.trim() || createDuplicate || createZoneMutation.isPending) || viewAsLock.locked}
            >
              {createZoneMutation.isPending ? <Spinner /> : <Plus className="size-4" />}
              {t("zoneCreateAction")}
            </Button>
          </form>
          {createDuplicate ? (
            <p id="zone-create-error" role="alert" className="text-sm text-destructive">
              {t("zoneDuplicate")}
            </p>
          ) : null}
        </FieldGroup>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full rounded-2xl" />
            <Skeleton className="h-14 w-full rounded-2xl" />
          </div>
        ) : zones.length === 0 ? (
          <EmptyState description={t("zoneEmpty")} className="p-6" />
        ) : (
          <ul className="space-y-3">
            {zones.map((zone) => {
              const isExpanded = expandedZoneId === zone.zoneId;
              const isRenaming = renamingZoneId === zone.zoneId;
              const staffDraft = staffDraftByZoneId[zone.zoneId] ?? zone.staffUserIds;
              const hasStaffChanges =
                staffDraft.length !== zone.staffUserIds.length ||
                !staffDraft.every((id) => zone.staffUserIds.includes(id));

              return (
                <li
                  key={zone.zoneId}
                  className="rounded-2xl border border-border/70 bg-background/55 p-3.5"
                >
                  <div className="flex items-center gap-2">
                    {isRenaming ? (
                      <>
                        <TextInput
                          aria-label={t("zoneRenameLabel")}
                          value={renameValue}
                          onChange={(event) => setRenameValue(event.target.value)}
                          aria-invalid={renameDuplicate || undefined}
                          aria-describedby={renameDuplicate ? "zone-rename-error" : undefined}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" && renameValue.trim() && !renameDuplicate && !renameZoneMutation.isPending) {
                              renameZoneMutation.mutate({ zoneId: zone.zoneId, name: renameValue.trim() });
                            }
                          }}
                          className="flex-1"
                          autoFocus
                        />
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="size-11 pointer-fine:sm:size-9"
                          aria-label={t("zoneRenameConfirm")}
                          disabled={!renameValue.trim() || renameDuplicate || renameZoneMutation.isPending}
                          onClick={() =>
                            renameZoneMutation.mutate({
                              zoneId: zone.zoneId,
                              name: renameValue.trim(),
                            })
                          }
                        >
                          {renameZoneMutation.isPending ? <Spinner /> : <Check className="size-4" />}
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="size-11 pointer-fine:sm:size-9"
                          aria-label={t("addOrderCancel")}
                          onClick={() => setRenamingZoneId(null)}
                        >
                          <X className="size-4" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <span className="flex-1 truncate text-sm font-semibold text-foreground">
                          {zone.name}
                        </span>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="size-11 pointer-fine:sm:size-9"
                          aria-label={t("zoneRenameAction", { name: zone.name })}
                          onClick={() => {
                            setRenamingZoneId(zone.zoneId);
                            setRenameValue(zone.name);
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="size-11 text-destructive hover:bg-destructive/10 hover:text-destructive pointer-fine:sm:size-9"
                          aria-label={t("zoneDeleteActionNamed", { name: zone.name })}
                          onClick={() => setConfirmingDeleteZoneId(zone.zoneId)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="size-11 pointer-fine:sm:size-9"
                          aria-label={t("zoneToggleDetails", { name: zone.name })}
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedZoneId((current) =>
                              current === zone.zoneId ? null : zone.zoneId
                            )
                          }
                        >
                          {isExpanded ? (
                            <ChevronUp className="size-4" />
                          ) : (
                            <ChevronDown className="size-4" />
                          )}
                        </Button>
                      </>
                    )}
                  </div>

                  {isRenaming && renameDuplicate ? (
                    <p id="zone-rename-error" role="alert" className="mt-2 text-sm text-destructive">
                      {t("zoneDuplicate")}
                    </p>
                  ) : null}

                  {isExpanded ? (
                    <div className="mt-3.5 space-y-4 border-t border-border/60 pt-3.5">
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                          {t("zoneTablesLabel")}
                        </p>
                        <div className="grid gap-1.5 sm:grid-cols-2">
                          {tables.map((table) => (
                            <CheckboxRow key={table.tableId}>
                              <input
                                type="checkbox"
                                className="cursor-pointer"
                                checked={table.zoneId === zone.zoneId}
                                disabled={
                                  setTableZoneMutation.isPending &&
                                  setTableZoneMutation.variables?.tableId === table.tableId
                                }
                                onChange={(event) =>
                                  toggleTableInZone(zone, table, event.target.checked)
                                }
                              />
                              <span>
                                {table.name}
                                {table.zoneId && table.zoneId !== zone.zoneId ? (
                                  <span className="text-xs text-muted-foreground">
                                    {" "}
                                    {t("zoneTableInOther", {
                                      zone: zoneNameById.get(table.zoneId) ?? "",
                                    })}
                                  </span>
                                ) : null}
                              </span>
                            </CheckboxRow>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                          {t("zoneStaffLabel")}
                        </p>
                        <div className="grid gap-1.5 sm:grid-cols-2">
                          {branchStaff.map((staffMember) => (
                            <CheckboxRow key={staffMember.staffUserId}>
                              <input
                                type="checkbox"
                                className="cursor-pointer"
                                checked={staffDraft.includes(staffMember.staffUserId)}
                                onChange={(event) =>
                                  toggleStaffInZone(
                                    zone,
                                    staffMember.staffUserId,
                                    event.target.checked
                                  )
                                }
                              />
                              <span>
                                {staffMember.firstName} {staffMember.lastName}
                              </span>
                            </CheckboxRow>
                          ))}
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="mt-2.5"
                          disabled={!hasStaffChanges || setZoneStaffMutation.isPending}
                          onClick={() =>
                            setZoneStaffMutation.mutate({
                              zoneId: zone.zoneId,
                              staffUserIds: staffDraft,
                            })
                          }
                        >
                          {setZoneStaffMutation.isPending ? <Spinner /> : <Check className="size-3.5" />}
                          {t("zoneSaveStaff")}
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
        <ConfirmDialog
          open={Boolean(zoneToDelete)}
          onOpenChange={(open) => {
            if (!open) {
              setConfirmingDeleteZoneId(null);
            }
          }}
          title={tc("title")}
          description={tc("description")}
          impact={
            zoneToDelete
              ? tc("impact", {
                  name: zoneToDelete.name,
                  tables: tables.filter((table) => table.zoneId === zoneToDelete.zoneId).length,
                  staff: zoneToDelete.staffUserIds.length,
                })
              : undefined
          }
          confirmLabel={tc("confirm")}
          tone="destructive"
          isPending={deleteZoneMutation.isPending}
          onConfirm={() =>
            zoneToDelete
              ? deleteZoneMutation.mutateAsync(zoneToDelete.zoneId).catch(() => undefined)
              : undefined
          }
        />
      </DialogContent>
    </Dialog>
    </>
  );
}
