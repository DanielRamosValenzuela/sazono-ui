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
  const [done, setDone] = useState(false);

  const branchAccess = session.user
    ? (getBranchAccessList(session.user).find((branch) => branch.branchId === branchId) ?? null)
    : null;
  const canCancelProduction = hasBranchPermission(branchAccess, [...PRODUCTION_CANCEL_ROLES]);
  const cancellable = orders.filter(
    (order) => canCancelProduction || CANCELLABLE_BY_ANYONE.includes(order.status),
  );

  const mutation = useMutation({
    mutationFn: async () => {
      for (const order of cancellable) {
        await ordersApi.cancelOrder(token!, order.id, { reason: t("cancelOrdersReason") });
      }
    },
    onSuccess: async () => {
      setDone(true);
      toast.success(t("cancelOrdersDone"));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["reports"] }),
        queryClient.invalidateQueries({ queryKey: ["kitchen"] }),
      ]);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : t("cancelOrdersError"));
    },
  });

  if (!token || done || cancellable.length === 0) {
    return null;
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 w-full rounded-full sm:h-9 sm:w-auto"
      disabled={mutation.isPending}
      onClick={() => mutation.mutate()}
    >
      {mutation.isPending ? <Spinner /> : <ChefHat className="size-4" aria-hidden="true" />}
      {t("cancelOrdersAction", { count: cancellable.length })}
    </Button>
  );
}
