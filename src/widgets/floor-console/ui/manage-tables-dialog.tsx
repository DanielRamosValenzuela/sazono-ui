"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Pencil, Power, QrCode, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { floorApi } from "@/shared/api/floor-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { getApiErrorCode } from "@/shared/lib/api-error-code";
import type { StatusTone } from "@/shared/lib/status-tone";
import type {
  FloorTable,
  FloorTableStatus,
  UpdateFloorTableRequest,
} from "@/shared/types/floor";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { FieldGroup, FieldLabel, TextInput } from "@/shared/ui/form-controls";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

const MAX_CAPACITY = 24;

const STATUS_TONE: Record<FloorTableStatus, StatusTone> = {
  AVAILABLE: "success",
  OCCUPIED: "warning",
  DISABLED: "neutral",
};

type ManageTablesDialogProps = {
  accessToken: string;
  tables: FloorTable[];
  canAdmin: boolean;
  onClose: () => void;
};

type PendingAction = { kind: "rotate" | "delete"; table: FloorTable };

export function ManageTablesDialog({
  accessToken,
  tables,
  canAdmin,
  onClose,
}: ManageTablesDialogProps) {
  const t = useTranslations("FloorConsole");
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);

  const errorMessage = (error: unknown, fallback: string) => {
    switch (getApiErrorCode(error)) {
      case "TABLE_HAS_ACTIVE_SESSION":
        return t("manageTablesErrorActiveSession");
      case "TABLE_HAS_HISTORY":
        return t("manageTablesErrorHistory");
      case "TABLE_CODE_TAKEN":
        return t("createDuplicateCode");
      case "TABLE_CODE_RESERVED":
        return t("manageTablesErrorReserved");
      case "TABLE_NOT_FOUND":
        return t("manageTablesErrorNotFound");
      default:
        return apiErrorMessage(error, fallback);
    }
  };

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["floor", "tables"] });

  const updateMutation = useMutation({
    mutationFn: ({
      tableId,
      payload,
    }: {
      tableId: string;
      payload: UpdateFloorTableRequest;
    }) => floorApi.updateTable(accessToken, tableId, payload),
    onSuccess: async (_table, { payload }) => {
      setEditingId(null);
      await refresh();
      toast.success(
        payload.status === "DISABLED"
          ? t("manageTablesDisabledToast")
          : payload.status === "AVAILABLE"
            ? t("manageTablesEnabledToast")
            : t("manageTablesSavedToast"),
      );
    },
    onError: (error) => {
      toast.error(errorMessage(error, t("manageTablesUpdateError")));
    },
  });

  const rotateMutation = useMutation({
    mutationFn: (tableId: string) => floorApi.rotateTableQr(accessToken, tableId),
    onSuccess: async () => {
      setPending(null);
      await refresh();
      toast.success(t("manageTablesRotateSuccess"));
    },
    onError: (error) => {
      toast.error(errorMessage(error, t("manageTablesRotateError")));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (tableId: string) => floorApi.deleteTable(accessToken, tableId),
    onSuccess: async () => {
      setPending(null);
      await refresh();
      toast.success(t("manageTablesDeleteSuccess"));
    },
    onError: (error) => {
      setPending(null);
      toast.error(errorMessage(error, t("manageTablesDeleteError")));
    },
  });

  const isRotate = pending?.kind === "rotate";

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl gap-5 overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("manageTablesTitle")}</DialogTitle>
          <DialogDescription>
            {canAdmin
              ? t("manageTablesDescription")
              : t("manageTablesDescriptionLimited")}
          </DialogDescription>
        </DialogHeader>

        {tables.length === 0 ? (
          <EmptyState description={t("manageTablesEmpty")} className="py-8" />
        ) : (
          <ul className="space-y-3">
            {tables.map((table) =>
              editingId === table.tableId ? (
                <TableEditRow
                  key={table.tableId}
                  table={table}
                  isPending={updateMutation.isPending}
                  onCancel={() => setEditingId(null)}
                  onSave={(payload) =>
                    updateMutation.mutate({ tableId: table.tableId, payload })
                  }
                />
              ) : (
                <TableRow
                  key={table.tableId}
                  table={table}
                  canAdmin={canAdmin}
                  busy={
                    updateMutation.isPending &&
                    updateMutation.variables?.tableId === table.tableId
                  }
                  onEdit={() => setEditingId(table.tableId)}
                  onToggle={() =>
                    updateMutation.mutate({
                      tableId: table.tableId,
                      payload: {
                        status:
                          table.status === "DISABLED" ? "AVAILABLE" : "DISABLED",
                      },
                    })
                  }
                  onRotate={() => setPending({ kind: "rotate", table })}
                  onDelete={() => setPending({ kind: "delete", table })}
                />
              ),
            )}
          </ul>
        )}

        <ConfirmDialog
          open={pending !== null}
          onOpenChange={(open) => {
            if (!open) {
              setPending(null);
            }
          }}
          tone={isRotate ? "warning" : "destructive"}
          isPending={rotateMutation.isPending || deleteMutation.isPending}
          title={
            isRotate ? t("manageTablesRotateTitle") : t("manageTablesDeleteTitle")
          }
          description={
            isRotate
              ? t("manageTablesRotateDescription")
              : t("manageTablesDeleteDescription")
          }
          impact={
            pending
              ? t(
                  isRotate
                    ? "manageTablesRotateImpact"
                    : "manageTablesDeleteImpact",
                  { name: pending.table.name, code: pending.table.code },
                )
              : undefined
          }
          confirmLabel={
            isRotate
              ? t("manageTablesRotateConfirm")
              : t("manageTablesDeleteConfirm")
          }
          onConfirm={() => {
            if (!pending) {
              return undefined;
            }

            const mutation = isRotate ? rotateMutation : deleteMutation;

            return mutation
              .mutateAsync(pending.table.tableId)
              .catch(() => undefined);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

type TableRowProps = {
  table: FloorTable;
  canAdmin: boolean;
  busy: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onRotate: () => void;
  onDelete: () => void;
};

function TableRow({
  table,
  canAdmin,
  busy,
  onEdit,
  onToggle,
  onRotate,
  onDelete,
}: TableRowProps) {
  const t = useTranslations("FloorConsole");
  const isDisabled = table.status === "DISABLED";
  const hasSession = table.currentSession !== null;
  const hintId = `manage-table-hint-${table.tableId}`;

  return (
    <li className="rounded-2xl border border-border/70 bg-background/55 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {table.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("manageTablesMeta", {
              code: table.code,
              capacity: table.capacity,
            })}
          </p>
        </div>
        <Badge variant={STATUS_TONE[table.status]}>
          {t(`tableStatus_${table.status}`)}
        </Badge>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11"
          disabled={busy}
          onClick={onEdit}
        >
          <Pencil className="size-3.5" />
          {t("manageTablesEdit")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11"
          disabled={busy || (!isDisabled && hasSession)}
          aria-describedby={!isDisabled && hasSession ? hintId : undefined}
          onClick={onToggle}
        >
          {busy ? <Spinner /> : <Power className="size-3.5" />}
          {isDisabled ? t("manageTablesEnable") : t("manageTablesDisable")}
        </Button>
        {canAdmin ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11"
            disabled={busy}
            onClick={onRotate}
          >
            <QrCode className="size-3.5" />
            {t("manageTablesRotate")}
          </Button>
        ) : null}
        {canAdmin ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={busy}
            onClick={onDelete}
          >
            <Trash2 className="size-3.5" />
            {t("manageTablesDelete")}
          </Button>
        ) : null}
      </div>

      {!isDisabled && hasSession ? (
        <p id={hintId} className="mt-2 text-xs text-muted-foreground">
          {t("manageTablesActiveSessionHint")}
        </p>
      ) : null}
    </li>
  );
}

type TableEditRowProps = {
  table: FloorTable;
  isPending: boolean;
  onCancel: () => void;
  onSave: (payload: UpdateFloorTableRequest) => void;
};

function TableEditRow({
  table,
  isPending,
  onCancel,
  onSave,
}: TableEditRowProps) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("FloorConsole");
  const [code, setCode] = useState(table.code);
  const [name, setName] = useState(table.name);
  const [capacity, setCapacity] = useState(String(table.capacity));
  const id = `manage-table-${table.tableId}`;
  const capacityNumber = Number(capacity);
  const capacityValid =
    Number.isInteger(capacityNumber) &&
    capacityNumber >= 1 &&
    capacityNumber <= MAX_CAPACITY;
  const valid = code.trim() !== "" && name.trim() !== "" && capacityValid;

  const submit = () => {
    const payload: UpdateFloorTableRequest = {};

    if (code.trim() !== table.code) {
      payload.code = code.trim();
    }
    if (name.trim() !== table.name) {
      payload.name = name.trim();
    }
    if (capacityNumber !== table.capacity) {
      payload.capacity = capacityNumber;
    }

    if (Object.keys(payload).length === 0) {
      onCancel();
      return;
    }

    onSave(payload);
  };

  return (
    <li className="rounded-2xl border border-primary/30 bg-background/55 p-3.5">
      <form
        noValidate
        className="grid gap-3 sm:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid && !isPending) {
            submit();
          }
        }}
      >
        <FieldGroup>
          <FieldLabel htmlFor={`${id}-code`}>{t("codeLabel")}</FieldLabel>
          <TextInput
            id={`${id}-code`}
            value={code}
            maxLength={20}
            autoFocus
            onChange={(event) => setCode(event.target.value)}
          />
        </FieldGroup>
        <FieldGroup>
          <FieldLabel htmlFor={`${id}-name`}>{t("nameLabel")}</FieldLabel>
          <TextInput
            id={`${id}-name`}
            value={name}
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
          />
        </FieldGroup>
        <FieldGroup>
          <FieldLabel htmlFor={`${id}-capacity`}>
            {t("capacityLabel")}
          </FieldLabel>
          <TextInput
            id={`${id}-capacity`}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_CAPACITY}
            aria-invalid={!capacityValid}
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
          />
          {!capacityValid ? (
            <p role="alert" className="text-xs text-destructive">
              {t("createCapacityInvalid")}
            </p>
          ) : null}
        </FieldGroup>
        <div className="flex flex-wrap gap-2 sm:col-span-3">
          <Button
            type="submit"
            title={viewAsLock.title}
            size="sm"
            className="min-h-11"
            disabled={!valid || isPending || viewAsLock.locked}
          >
            {isPending ? <Spinner /> : <Check className="size-3.5" />}
            {t("manageTablesSave")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11"
            disabled={isPending}
            onClick={onCancel}
          >
            <X className="size-3.5" />
            {t("addOrderCancel")}
          </Button>
        </div>
      </form>
    </li>
  );
}
