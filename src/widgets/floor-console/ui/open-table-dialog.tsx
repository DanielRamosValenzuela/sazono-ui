"use client";

import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { DoorOpen } from "lucide-react";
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
import type {
  FloorTable,
  TableSessionDetail,
  TableSessionSource,
} from "@/shared/types/floor";
import { FieldGroup, FieldLabel, NumberStepper } from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { apiErrorMessage } from "@/shared/lib/api-error-message";

type OpenTableDialogProps = {
  accessToken: string;
  branchId: string;
  table: FloorTable;
  openedBySource: TableSessionSource;
  showZoneWarning: boolean;
  onOpened: (session: TableSessionDetail) => void;
  onClose: () => void;
};

export function OpenTableDialog({
  accessToken,
  table,
  openedBySource,
  showZoneWarning,
  onOpened,
  onClose,
}: OpenTableDialogProps) {
  const t = useTranslations("FloorConsole");
  const guestLabelId = useId();
  const [guestCount, setGuestCount] = useState(table.capacity > 0 ? table.capacity : 1);

  const openTableMutation = useMutation({
    mutationFn: () =>
      floorApi.openTableSession(accessToken, {
        tableId: table.tableId,
        openedBySource,
        guestCount,
      }),
    onSuccess: (openedSession) => {
      onOpened(openedSession);
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("openError")));
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("openAction")}</DialogTitle>
          <DialogDescription>{t("openDialogDescription")}</DialogDescription>
        </DialogHeader>

        <FieldGroup>
          <FieldLabel id={guestLabelId}>{t("guestCountLabel")}</FieldLabel>
          <NumberStepper
            labelledBy={guestLabelId}
            value={guestCount}
            onChange={setGuestCount}
            min={1}
            max={30}
          />
        </FieldGroup>

        {showZoneWarning ? (
          <InlineAlert tone="warning" className="rounded-2xl p-3 text-sm">
            {t("openZoneWarning")}
          </InlineAlert>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="ghost" className="min-h-11 pointer-fine:min-h-0" onClick={onClose}>
            {t("addOrderCancel")}
          </Button>
          <Button
            type="button"
            className="min-h-11 pointer-fine:min-h-0"
            disabled={openTableMutation.isPending}
            onClick={() => openTableMutation.mutate()}
          >
            {openTableMutation.isPending ? <Spinner /> : <DoorOpen className="size-4" />}
            {openTableMutation.isPending ? t("openSubmitting") : t("openAction")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
