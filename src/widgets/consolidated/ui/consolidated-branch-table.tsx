"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/shared/lib/format";
import type { ConsolidatedSummary } from "@/shared/types/consolidated";
import { Delta } from "@/widgets/reports/ui/kpi-strip";
import { formatPercent, negativeClass } from "@/widgets/reports/ui/report-format";
import {
  BodyCell,
  FootCell,
  HeadCell,
  TableScroller,
} from "@/widgets/reports/ui/report-table";
import { Card } from "@/components/ui/card";

export function ConsolidatedBranchTable({
  data,
}: {
  data: ConsolidatedSummary;
}) {
  const t = useTranslations("Consolidated");
  const locale = useLocale();
  const rows = useMemo(
    () =>
      [...data.branches].sort(
        (left, right) =>
          Number(right.current.netSales) - Number(left.current.netSales),
      ),
    [data.branches],
  );
  const { current: totals } = data.totals;

  return (
    <Card
      aria-label={t("tableTitle")}
      variant="plain"
      as="section"
      className="p-6"
    >
      <h2 className="text-lg font-semibold">{t("tableTitle")}</h2>
      <TableScroller className="mt-4">
        <table className="w-full text-sm">
          <caption className="sr-only">{t("tableCaption")}</caption>
          <thead>
            <tr>
              <HeadCell className="sticky top-0 left-0 z-20">
                {t("col.branch")}
              </HeadCell>
              <HeadCell align="right">{t("col.net")}</HeadCell>
              <HeadCell align="right">{t("col.share")}</HeadCell>
              <HeadCell align="right">{t("col.bills")}</HeadCell>
              <HeadCell align="right">{t("col.averageTicket")}</HeadCell>
              <HeadCell align="right">{t("col.tips")}</HeadCell>
              <HeadCell align="right">{t("col.refunded")}</HeadCell>
              <HeadCell align="right">{t("col.actions")}</HeadCell>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.branchId}>
                <BodyCell className="sticky left-0 z-[5] max-w-56 bg-card whitespace-normal">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium break-words">{row.name}</span>
                    {row.branchId === data.highlights.bestBranchId ? (
                      <Badge variant="secondary">{t("badgeBest")}</Badge>
                    ) : null}
                    {row.branchId === data.highlights.worstBranchId ? (
                      <Badge variant="outline">{t("badgeLowest")}</Badge>
                    ) : null}
                  </div>
                </BodyCell>
                <BodyCell align="right" className="tabular-nums">
                  <span
                    className={cn(
                      "font-semibold",
                      negativeClass(row.current.netSales),
                    )}
                  >
                    {formatMoney(row.current.netSales)}
                  </span>
                  {row.delta?.netSales ? (
                    <div className="mt-0.5">
                      <Delta
                        delta={row.delta.netSales}
                        locale={locale}
                        money
                      />
                    </div>
                  ) : null}
                </BodyCell>
                <BodyCell align="right" className="tabular-nums">
                  {formatPercent(row.shareOfNet, locale)}
                </BodyCell>
                <BodyCell align="right" className="tabular-nums">
                  {row.current.bills}
                </BodyCell>
                <BodyCell align="right" className="tabular-nums">
                  {formatMoney(row.current.averageTicket)}
                </BodyCell>
                <BodyCell align="right" className="tabular-nums">
                  {formatMoney(row.current.tips)}
                </BodyCell>
                <BodyCell align="right" className="tabular-nums">
                  {formatMoney(row.current.refunded)}
                </BodyCell>
                <BodyCell align="right">
                  <Link
                    href={`/admin/reports?branch=${row.branchId}&preset=custom&from=${row.from}&to=${row.to}`}
                    aria-label={t("viewReportsFor", { branch: row.name })}
                    className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dark:border-input dark:bg-input/30"
                  >
                    {t("viewReports")}
                  </Link>
                </BodyCell>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <FootCell className="sticky bottom-0 left-0 z-20">
                {t("totalRow")}
              </FootCell>
              <FootCell align="right" className="tabular-nums">
                {formatMoney(totals.netSales)}
              </FootCell>
              <FootCell align="right" className="tabular-nums">
                {formatPercent(Number(totals.netSales) > 0 ? 100 : 0, locale)}
              </FootCell>
              <FootCell align="right" className="tabular-nums">
                {totals.bills}
              </FootCell>
              <FootCell align="right" className="tabular-nums">
                {formatMoney(totals.averageTicket)}
              </FootCell>
              <FootCell align="right" className="tabular-nums">
                {formatMoney(totals.tips)}
              </FootCell>
              <FootCell align="right" className="tabular-nums">
                {formatMoney(totals.refunded)}
              </FootCell>
              <FootCell align="right">{null}</FootCell>
            </tr>
          </tfoot>
        </table>
      </TableScroller>
    </Card>
  );
}
