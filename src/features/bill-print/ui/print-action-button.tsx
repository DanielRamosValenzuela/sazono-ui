"use client";

import type { ReactNode } from "react";
import { useReceiptPrinters } from "../model/use-receipt-printers";
import type { PrintEnqueueResult } from "@/shared/types/bill-print";
import { PrintActions } from "./print-actions";

type PrintActionButtonProps = {
  token: string | null;
  branchId: string;
  label: string;
  icon: ReactNode;
  run: (printerId?: string) => Promise<PrintEnqueueResult>;
  variant?: "outline" | "default" | "secondary";
  className?: string;
  buttonClassName?: string;
  disabled?: boolean;
};

export function PrintActionButton({
  token,
  branchId,
  label,
  icon,
  run,
  variant = "outline",
  className,
  buttonClassName,
  disabled,
}: PrintActionButtonProps) {
  const state = useReceiptPrinters(token, branchId);

  return (
    <PrintActions
      state={state}
      variant={variant}
      className={className}
      buttonClassName={buttonClassName}
      groupLabel={label}
      actions={[{ key: "single", label, icon, run, disabled }]}
    />
  );
}
