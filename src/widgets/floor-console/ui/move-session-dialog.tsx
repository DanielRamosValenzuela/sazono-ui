"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft } from "lucide-react";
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
import { floorApi } from "@/shared/api/floor-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import type { FloorTable, TableZone } from "@/shared/types/floor";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { TransferPicker } from "./table-transfer-picker";
import {
  errorCode,
  invalidateTransferQueries,
  isRouteMissing,
} from "./table-transfer-support";

type MoveSessionDialogProps = {
  accessToken: string;
  tableSessionId: string;
  currentTable: FloorTable;
  tables: FloorTable[];
  zones: TableZone[];
  onMoved: (toTableId: string) => void;
  onClose: () => void;
};

const KEEP_OPEN_CODES = ["TABLE_OCCUPIED", "TABLE_NOT_FOUND", "TABLE_DISABLED"];
const CLOSE_CODES = ["TABLE_SESSION_NOT_ACTIVE", "TABLE_SESSION_TABLE_CHANGED"];

export function MoveSessionDialog({
  accessToken,
  tableSessionId,
  currentTable,
  tables,
  zones,
  onMoved,
  onClose,
}: MoveSessionDialogProps) {
  const t = useTranslations("FloorConsole");
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState("");

  const options = useMemo(
    () =>
      tables
        .filter(
          (table) =>
            table.tableId !== currentTable.tableId &&
            table.status !== "DISABLED" &&
            !table.currentSession,
        )
        .map((table) => ({
          tableId: table.tableId,
          code: table.code,
          name: table.name,
          zoneId: table.zoneId,
          detail:
            table.capacity > 0
              ? t("moveOptionCapacity", { capacity: table.capacity })
              : undefined,
        })),
    [tables, currentTable.tableId, t],
  );
  const selectedTable = options.find((option) => option.tableId === selectedId);

  const moveMutation = useMutation({
    mutationFn: (targetTableId: string) =>
      floorApi.moveTableSession(accessToken, tableSessionId, {
        targetTableId,
        expectedTableId: currentTable.tableId,
      }),
    onSuccess: async (response) => {
      if (response.moved && currentTable.currentSession) {
        const movedSession = currentTable.currentSession;
        queryClient.setQueryData<FloorTable[]>(
          ["floor", "tables", currentTable.branchId],
          (list) =>
            list?.map((table) => {
              if (table.tableId === response.previousTableId) {
                return { ...table, status: "AVAILABLE", currentSession: null };
              }
              if (table.tableId === response.tableId) {
                return { ...table, status: "OCCUPIED", currentSession: movedSession };
              }
              return table;
            }),
        );
        queryClient.setQueryData(["floor", "current-session", response.tableId], response);
      }
      onMoved(response.tableId);
      await invalidateTransferQueries(
        queryClient,
        response.moved ? response.previousTableId : undefined,
      );
      const targetName =
        tables.find((table) => table.tableId === response.tableId)?.name ?? "";
      toast.success(
        response.moved
          ? t("moveSuccess", { table: targetName })
          : t("moveNoop", { table: targetName }),
      );
      onClose();
    },
    onError: (error) => {
      if (isRouteMissing(error)) {
        toast.error(t("moveUnavailable"));
        return;
      }
      const code = errorCode(error);
      toast.error(apiErrorMessage(error, t("moveError")));
      if (code && KEEP_OPEN_CODES.includes(code)) {
        void queryClient.invalidateQueries({ queryKey: ["floor", "tables"] });
        setSelectedId("");
        return;
      }
      if (code && CLOSE_CODES.includes(code)) {
        void invalidateTransferQueries(queryClient);
        onClose();
      }
    },
  });

  const pending = moveMutation.isPending;

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent showCloseButton={!pending}>
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ArrowRightLeft className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 pr-8">
              <DialogTitle>{t("moveTitle")}</DialogTitle>
              <DialogDescription>{t("moveDescription")}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <p className="rounded-lg bg-muted/60 p-3 text-sm font-medium text-foreground">
          {t("moveCurrentTable", { table: currentTable.name })}
        </p>

        <TransferPicker
          legend={t("moveTablesLabel")}
          emptyText={t("moveEmpty")}
          options={options}
          zones={zones}
          value={selectedId}
          disabled={pending}
          onChange={setSelectedId}
        />

        <InlineAlert tone="info" role="note">
          {t("moveQrNotice")}
        </InlineAlert>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11 pointer-fine:min-h-0"
            disabled={pending}
            onClick={onClose}
          >
            {t("addOrderCancel")}
          </Button>
          <Button
            type="button"
            className="min-h-11 pointer-fine:min-h-0"
            disabled={!selectedTable || pending}
            onClick={() => selectedTable && moveMutation.mutate(selectedTable.tableId)}
          >
            {pending ? <Spinner /> : null}
            {pending
              ? t("moveSubmitting")
              : selectedTable
                ? t("moveSubmit", { table: selectedTable.name })
                : t("moveSubmitIdle")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
