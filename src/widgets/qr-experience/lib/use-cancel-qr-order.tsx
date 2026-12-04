"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { qrApi } from "@/shared/api/qr-api";
import { getApiErrorCode } from "@/shared/lib/api-error-code";
import { useConfirm } from "@/shared/ui/confirm-dialog";

export function useCancelQrOrder(qrToken: string, onCancelled?: () => void) {
  const t = useTranslations("QrPage");
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirm();

  const mutation = useMutation({
    mutationFn: (orderId: string) => qrApi.cancelOrder(qrToken, orderId),
    onSuccess: () => {
      toast.success(t("cancelOrder_successToast"));
      onCancelled?.();
    },
    onError: (error) => {
      const code = getApiErrorCode(error);

      if (code === "PAYMENT_IN_PROGRESS") {
        toast.error(t("cancelOrder_inProgressToast"));
        return;
      }

      if (code === "ORDER_NOT_CANCELLABLE") {
        toast.error(t("cancelOrder_notCancellableToast"));
        onCancelled?.();
        return;
      }

      toast.error(t("cancelOrder_errorToast"));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["qr-orders", qrToken] });
      void queryClient.invalidateQueries({ queryKey: ["qr-bill", qrToken] });
    },
  });

  const cancelOrder = async (orderId: string) => {
    const answer = await confirm({
      title: t("cancelOrder_confirmTitle"),
      description: t("cancelOrder_confirmDescription"),
      confirmLabel: t("cancelOrder_confirmAction"),
      cancelLabel: t("cancelOrder_keep"),
      tone: "destructive",
    });

    if (answer !== false) {
      mutation.mutate(orderId);
    }
  };

  return { cancelOrder, dialog, isCancelling: mutation.isPending };
}
