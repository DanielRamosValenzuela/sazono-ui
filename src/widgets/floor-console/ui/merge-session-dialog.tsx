"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Merge } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { ApiError } from "@/shared/api/http-client";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { formatMoney } from "@/shared/lib/format";
import type { BranchOpenBill } from "@/shared/types/billing";
import type { FloorTable, TableZone } from "@/shared/types/floor";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { TransferPicker } from "./table-transfer-picker";
import {
  errorCode,
  invalidateTransferQueries,
  isRouteMissing,
} from "./table-transfer-support";

export type MergeSource = {
  tableSessionId: string;
  tableId: string;
  tableName: string;
  orderCount: number;
  amount: number;
};

type MergeSessionDialogProps = {
  accessToken: string;
  source: MergeSource;
  tables: FloorTable[];
  zones: TableZone[];
  openBillsByTableId: Map<string, BranchOpenBill>;
  onMerged: (toTableId: string) => void;
  onClose: () => void;
};

const CLOSE_CODES = ["TABLE_SESSION_NOT_ACTIVE"];
const CLEAR_SELECTION_CODES = [
  "TABLE_SESSION_NOT_FOUND",
  "MERGE_TARGET_NOT_ACTIVE",
  "MERGE_TARGET_PAID",
  "MERGE_SESSION_WITHOUT_BILL",
];

export function MergeSessionDialog({
  accessToken,
  source,
  tables,
  zones,
  openBillsByTableId,
  onMerged,
  onClose,
}: MergeSessionDialogProps) {
  const t = useTranslations("FloorConsole");
  const tc = useTranslations("ConfirmActions.floor.floor-merge-session");
  const queryClient = useQueryClient();
  const { confirm, dialog: confirmDialog } = useConfirm();
  const [selectedId, setSelectedId] = useState("");

  const options = useMemo(
    () =>
      tables
        .filter(
          (table) =>
            table.tableId !== source.tableId &&
            table.currentSession?.status === "OPEN" &&
            openBillsByTableId.has(table.tableId),
        )
        .map((table) => {
          const bill = openBillsByTableId.get(table.tableId);
          const partial = bill
            ? Number(bill.remainingAmount) < Number(bill.totalAmount)
            : false;
          return {
            tableId: table.tableId,
            code: table.code,
            name: table.name,
            zoneId: table.zoneId,
            detail: bill ? (
              <>
                <span>
                  {t("mergeOptionTotal", {
                    amount: formatMoney(Number(bill.totalAmount), "CLP"),
                  })}
                </span>
                {partial ? (
                  <Badge variant="secondary">{t("mergePartialBadge")}</Badge>
                ) : null}
              </>
            ) : null,
          };
        }),
    [tables, source.tableId, openBillsByTableId, t],
  );
  const selectedTable = tables.find((table) => table.tableId === selectedId);
  const selectedOption = options.find((option) => option.tableId === selectedId);

  const mergeMutation = useMutation({
    mutationFn: (targetTableSessionId: string) =>
      floorApi.mergeTableSessions(accessToken, source.tableSessionId, {
        targetTableSessionId,
      }),
    onSuccess: async (response) => {
      onMerged(response.targetTableId);
      await invalidateTransferQueries(
        queryClient,
        response.merged ? response.sourceTableId : undefined,
      );
      toast.success(
        response.merged
          ? t("mergeSuccess", { table: selectedTable?.name ?? "" })
          : t("mergeNoop"),
      );
      onClose();
    },
    onError: (error) => {
      if (isRouteMissing(error)) {
        toast.error(t("mergeUnavailable"));
        return;
      }
      const code = errorCode(error);
      toast.error(apiErrorMessage(error, t("mergeError")));
      const clearsSelection = code !== null && CLEAR_SELECTION_CODES.includes(code);
      if ((error instanceof ApiError && error.status === 409) || clearsSelection) {
        void queryClient.invalidateQueries({ queryKey: ["floor", "tables"] });
        void queryClient.invalidateQueries({ queryKey: ["billing", "open-bills"] });
      }
      if (code && CLOSE_CODES.includes(code)) {
        void invalidateTransferQueries(queryClient);
        onClose();
        return;
      }
      if (clearsSelection) {
        setSelectedId("");
      }
    },
  });

  const pending = mergeMutation.isPending;
  const targetSessionId = selectedTable?.currentSession?.tableSessionId;

  const handleContinue = async () => {
    if (!selectedTable || !targetSessionId) {
      return;
    }
    const accepted = await confirm({
      title: tc("title"),
      description: tc("description", {
        from: source.tableName,
        to: selectedTable.name,
      }),
      impact: tc("impact", {
        orders: source.orderCount,
        amount: formatMoney(source.amount, "CLP"),
        to: selectedTable.name,
      }),
      confirmLabel: tc("confirm"),
      tone: "warning",
    });
    if (accepted !== false) {
      mergeMutation.mutate(targetSessionId);
    }
  };

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
        <DialogContent showCloseButton={!pending}>
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Merge className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 pr-8">
                <DialogTitle>{t("mergeTitle")}</DialogTitle>
                <DialogDescription>
                  {t("mergeDescription", { table: source.tableName })}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <TransferPicker
            legend={t("mergeTablesLabel")}
            emptyText={t("mergeEmpty")}
            options={options}
            zones={zones}
            value={selectedOption ? selectedId : ""}
            disabled={pending}
            onChange={setSelectedId}
          />

          <InlineAlert tone="info" role="note">
            {t("mergeQrNotice")}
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
              disabled={!selectedOption || pending}
              onClick={() => void handleContinue()}
            >
              {pending ? <Spinner /> : null}
              {pending ? t("mergeSubmitting") : t("mergeContinue")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {confirmDialog}
    </>
  );
}
