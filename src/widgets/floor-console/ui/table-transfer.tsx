"use client";

import { useCallback, useId, useState } from "react";
import { ArrowRightLeft, Merge } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useHistoryOverlay } from "@/shared/lib/use-history-overlay";
import type { BranchOpenBill, CurrentBill } from "@/shared/types/billing";
import type { FloorTable, TableZone } from "@/shared/types/floor";
import { FieldHint } from "@/shared/ui/form-controls";
import { MergeSessionDialog, MoveSessionDialog } from "./lazy-dialogs";
import type { MergeSource } from "./merge-session-dialog";

type TransferRequest =
  | { kind: "move"; tableSessionId: string; sourceTableId: string }
  | { kind: "merge"; source: MergeSource };

export type MergeAvailability = "ready" | "loading" | "blocked";

export function useTableTransfer() {
  const [request, setRequest] = useState<TransferRequest | null>(null);
  const close = useCallback(() => setRequest(null), []);

  useHistoryOverlay(request?.kind === "move", close);
  useHistoryOverlay(request?.kind === "merge", close);

  return {
    request,
    close,
    openMove: (tableSessionId: string, sourceTableId: string) =>
      setRequest({ kind: "move", tableSessionId, sourceTableId }),
    openMerge: (source: MergeSource) => setRequest({ kind: "merge", source }),
  };
}

export function getMergeAvailability(bill: CurrentBill | undefined): MergeAvailability {
  if (!bill) {
    return "loading";
  }
  const total = Number(bill.totalAmount);
  const blocked =
    bill.status !== "OPEN" ||
    Number(bill.tipAmount) > 0 ||
    Number(bill.discountAmount ?? 0) > 0 ||
    Number(bill.remainingAmount) < total;
  return blocked ? "blocked" : "ready";
}

type TableTransferButtonsProps = {
  canMove: boolean;
  canMerge: boolean;
  mergeAvailability: MergeAvailability;
  onMove: () => void;
  onMerge: () => void;
};

export function TableTransferButtons({
  canMove,
  canMerge,
  mergeAvailability,
  onMove,
  onMerge,
}: TableTransferButtonsProps) {
  const t = useTranslations("FloorConsole");
  const hintId = useId();

  if (!canMove && !canMerge) {
    return null;
  }

  return (
    <div className="space-y-2">
      {canMove ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          onClick={onMove}
        >
          <ArrowRightLeft className="size-4" aria-hidden="true" />
          {t("moveAction")}
        </Button>
      ) : null}
      {canMerge ? (
        <>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full"
            disabled={mergeAvailability !== "ready"}
            aria-describedby={mergeAvailability === "blocked" ? hintId : undefined}
            onClick={onMerge}
          >
            <Merge className="size-4" aria-hidden="true" />
            {t("mergeAction")}
          </Button>
          {mergeAvailability === "blocked" ? (
            <FieldHint id={hintId}>{t("mergeBlockedHint")}</FieldHint>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

type TableTransferDialogsProps = {
  request: ReturnType<typeof useTableTransfer>["request"];
  accessToken: string;
  tables: FloorTable[];
  zones: TableZone[];
  openBillsByTableId: Map<string, BranchOpenBill>;
  onTransferred: (toTableId: string) => void;
  onClose: () => void;
};

export function TableTransferDialogs({
  request,
  accessToken,
  tables,
  zones,
  openBillsByTableId,
  onTransferred,
  onClose,
}: TableTransferDialogsProps) {
  if (!request) {
    return null;
  }

  if (request.kind === "move") {
    const currentTable = tables.find((table) => table.tableId === request.sourceTableId);
    if (!currentTable) {
      return null;
    }
    return (
      <MoveSessionDialog
        accessToken={accessToken}
        tableSessionId={request.tableSessionId}
        currentTable={currentTable}
        tables={tables}
        zones={zones}
        onMoved={onTransferred}
        onClose={onClose}
      />
    );
  }

  return (
    <MergeSessionDialog
      accessToken={accessToken}
      source={request.source}
      tables={tables}
      zones={zones}
      openBillsByTableId={openBillsByTableId}
      onMerged={onTransferred}
      onClose={onClose}
    />
  );
}
