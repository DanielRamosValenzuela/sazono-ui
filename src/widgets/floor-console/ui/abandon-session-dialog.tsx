"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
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
import { formatMoney } from "@/shared/lib/format";
import { FieldGroup, FieldLabel, TextArea } from "@/shared/ui/form-controls";
import { apiErrorMessage } from "@/shared/lib/api-error-message";

export type AbandonSessionSummary = {
  remaining: number;
  paid: number;
  inProgressOrders: number;
};

type AbandonSessionDialogProps = {
  accessToken: string;
  tableSessionId: string;
  summary?: AbandonSessionSummary;
  onAbandoned?: () => void;
  onClose: () => void;
};

export function AbandonSessionDialog({
  accessToken,
  tableSessionId,
  summary,
  onAbandoned,
  onClose,
}: AbandonSessionDialogProps) {
  const t = useTranslations("FloorConsole");
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");

  const abandonMutation = useMutation({
    mutationFn: () =>
      floorApi.abandonTableSession(accessToken, tableSessionId, {
        closeReason: reason.trim(),
      }),
    onSuccess: async () => {
      toast.success(t("abandonSuccess"));
      await queryClient.invalidateQueries({ queryKey: ["floor", "tables"] });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["floor", "counter-sessions"] }),
        queryClient.invalidateQueries({ queryKey: ["billing", "open-bills"] }),
        queryClient.invalidateQueries({ queryKey: ["floor", "current-session"] }),
        queryClient.invalidateQueries({ queryKey: ["billing", "current-bill"] }),
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
      ]);
      onAbandoned?.();
      onClose();
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("abandonError")));
    },
  });

  const canSubmit = reason.trim().length > 0;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <DialogTitle>{t("abandonTitle")}</DialogTitle>
              <DialogDescription>{t("abandonDescription")}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {summary ? (
          <ul className="space-y-1 rounded-lg bg-muted/60 p-3 text-sm leading-6 text-foreground">
            <li>{t("abandonImpactRemaining", { amount: formatMoney(summary.remaining, "CLP") })}</li>
            {summary.paid > 0 ? (
              <li>{t("abandonImpactPaid", { amount: formatMoney(summary.paid, "CLP") })}</li>
            ) : null}
            {summary.inProgressOrders > 0 ? (
              <li>{t("abandonImpactInProgress", { count: summary.inProgressOrders })}</li>
            ) : null}
          </ul>
        ) : null}

        <FieldGroup>
          <FieldLabel htmlFor="abandon-reason">{t("abandonReasonLabel")}</FieldLabel>
          <TextArea
            id="abandon-reason"
            rows={3}
            placeholder={t("abandonReasonPlaceholder")}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </FieldGroup>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t("addOrderCancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!canSubmit || abandonMutation.isPending}
            onClick={() => abandonMutation.mutate()}
          >
            {abandonMutation.isPending ? <Spinner /> : null}
            {abandonMutation.isPending ? t("abandonSubmitting") : t("abandonSubmit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
