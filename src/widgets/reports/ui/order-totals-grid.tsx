"use client";

import { useTranslations } from "next-intl";
import { formatMoney } from "@/shared/lib/format";
import type { OrderDetailResponse } from "@/shared/types/reports";
import { DetailGrid } from "./report-parts";

type OrderTotalsGridProps = {
  totals: OrderDetailResponse["totals"];
};

export function OrderTotalsGrid({ totals }: OrderTotalsGridProps) {
  const t = useTranslations("Reports");
  const hasTaxBreakdown =
    totals.subtotal !== undefined && totals.tax !== undefined;

  return (
    <DetailGrid
      className="rounded-2xl border border-border/70 bg-muted/40 p-4 sm:grid-cols-3"
      items={[
        [t("orderDetail.itemsTotal"), formatMoney(totals.itemsTotal)],
        [t("orderDetail.excludedTotal"), formatMoney(totals.excludedItemsTotal)],
        ...(Number(totals.discount ?? 0) > 0
          ? ([
              [
                t("orderDetail.discount"),
                `- ${formatMoney(totals.discount ?? 0)}`,
              ],
            ] as Array<[string, string]>)
          : []),
        ...(hasTaxBreakdown
          ? ([
              [t("orderDetail.subtotal"), formatMoney(totals.subtotal ?? 0)],
              [t("orderDetail.tax"), formatMoney(totals.tax ?? 0)],
            ] as Array<[string, string]>)
          : []),
        [t("orderDetail.billTotal"), formatMoney(totals.billTotal)],
        [t("orderDetail.paid"), formatMoney(totals.paid)],
        [t("colTip"), formatMoney(totals.tip)],
        [t("orderDetail.collected"), formatMoney(totals.collected)],
        [t("orderDetail.remaining"), formatMoney(totals.remaining)],
        [t("orderDetail.difference"), formatMoney(totals.difference)],
        [t("colRefunded"), formatMoney(totals.refunded)],
        [t("orderDetail.refundedTip"), formatMoney(totals.refundedTip)],
        [t("colNet"), formatMoney(totals.net)],
      ]}
    />
  );
}
