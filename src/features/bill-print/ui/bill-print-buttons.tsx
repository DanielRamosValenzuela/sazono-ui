"use client";

import { Printer, ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";
import { billPrintApi } from "@/shared/api/bill-print-api";
import type { BillStatus } from "@/shared/types/billing";
import { useReceiptPrinters } from "../model/use-receipt-printers";
import { PrintActions, type PrintAction } from "./print-actions";

type BillPrintButtonsProps = {
  token: string | null;
  branchId: string;
  billId: string;
  status: BillStatus;
  hasPayments: boolean;
  show: "preBill" | "receipt" | "both";
  className?: string;
};

export function BillPrintButtons({
  token,
  branchId,
  billId,
  status,
  hasPayments,
  show,
  className,
}: BillPrintButtonsProps) {
  const t = useTranslations("BillPrint");
  const state = useReceiptPrinters(token, branchId);
  const actions: PrintAction[] = [];

  if (
    show !== "receipt" &&
    (status === "OPEN" || status === "PARTIALLY_PAID")
  ) {
    actions.push({
      key: "preBill",
      label: t("preBill"),
      icon: <Printer aria-hidden="true" />,
      run: (printerId) =>
        billPrintApi.printPreBill(token!, branchId, billId, printerId),
    });
  }

  if (show !== "preBill" && (status === "PAID" || hasPayments)) {
    actions.push({
      key: "receipt",
      label: t("receipt"),
      icon: <ReceiptText aria-hidden="true" />,
      run: (printerId) =>
        billPrintApi.printReceipt(token!, branchId, billId, printerId),
    });
  }

  if (!token || actions.length === 0) {
    return null;
  }

  return <PrintActions state={state} actions={actions} className={className} />;
}
