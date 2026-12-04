"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChefHat } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { ordersApi } from "@/shared/api/orders-api";
import { getBranchAccessList, hasBranchPermission } from "@/shared/lib/branch-access";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { apiErrorMessage } from "@/shared/lib/api-error-message";

const CANCELLABLE_BY_ANYONE = ["DRAFT", "AWAITING_PAYMENT", "PAYMENT_FAILED", "CONFIRMED", "ROUTED"];
const PRODUCTION_CANCEL_ROLES = ["ADMIN", "SUPERVISOR"] as const;

type RefundCancelOrdersProps = {
  token: string | null;
  branchId: string;
  orders: { id: string; status: string }[];
};

export function RefundCancelOrders({ token, branchId, orders }: RefundCancelOrdersProps) {
  const t = useTranslations("Refunds");
  const session = useAdminSession();
  const queryClient = useQueryClient();
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const { confirm, dialog } = useConfirm();

  const branchAccess = session.user
    ? (getBranchAccessList(session.user).find((branch) => branch.branchId === branchId) ?? null)
    : null;
  const canCancelProduction = hasBranchPermission(branchAccess, [...PRODUCTION_CANCEL_ROLES]);
  const cancellable = orders.filter(
    (order) =>
      !doneIds.includes(order.id) &&
      (canCancelProduction || CANCELLABLE_BY_ANYONE.includes(order.status)),
  );

  const mutation = useMutation({
    mutationFn: async () => {
      for (const order of cancellable) {
        await ordersApi.cancelOrder(token!, order.id, { reason: t("cancelOrdersReason") });
        setDoneIds((current) => [...current, order.id]);
      }
    },
    onSuccess: () => {
      toast.success(t("cancelOrdersDone"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("cancelOrdersError")));
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["reports"] }),
        queryClient.invalidateQueries({ queryKey: ["kitchen"] }),
      ]),
  });

  const handleClick = async () => {
    const confirmed = await confirm({
      title: t("cancelOrdersConfirmTitle"),
      description: t("cancelOrdersConfirmDescription", { count: cancellable.length }),
      confirmLabel: t("cancelOrdersConfirm"),
      tone: "warning",
    });
    if (confirmed) {
      mutation.mutate();
    }
  };

  if (!token || cancellable.length === 0) {
    return null;
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full rounded-full pointer-fine:sm:h-9 sm:w-auto"
        disabled={mutation.isPending}
        onClick={handleClick}
      >
        {mutation.isPending ? <Spinner /> : <ChefHat className="size-4" aria-hidden="true" />}
        {t("cancelOrdersAction", { count: cancellable.length })}
      </Button>
      {dialog}
    </>
  );
}
