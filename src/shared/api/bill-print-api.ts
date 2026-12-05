import { apiRequest } from "@/shared/api/http-client";
import type {
  PrintEnqueueResult,
  ReceiptPrinter,
} from "@/shared/types/bill-print";

const base = (branchId: string) => `/branches/${branchId}/print`;

function enqueue(
  token: string,
  path: string,
  body: Record<string, string>
) {
  return apiRequest<PrintEnqueueResult>(path, {
    method: "POST",
    token,
    body: Object.keys(body).length > 0 ? body : undefined,
  });
}

export const billPrintApi = {
  listReceiptPrinters(token: string, branchId: string) {
    return apiRequest<ReceiptPrinter[]>(
      `${base(branchId)}/receipt-printers`,
      { token }
    );
  },
  printPreBill(
    token: string,
    branchId: string,
    billId: string,
    printerId?: string
  ) {
    return enqueue(
      token,
      `${base(branchId)}/bills/${billId}/precuenta`,
      printerId ? { printerId } : {}
    );
  },
  printReceipt(
    token: string,
    branchId: string,
    billId: string,
    printerId?: string
  ) {
    return enqueue(
      token,
      `${base(branchId)}/bills/${billId}/receipt`,
      printerId ? { printerId } : {}
    );
  },
  printCreditNote(
    token: string,
    branchId: string,
    refundId: string,
    printerId?: string
  ) {
    return enqueue(
      token,
      `${base(branchId)}/refunds/${refundId}/credit-note`,
      printerId ? { printerId } : {}
    );
  },
  printZReport(
    token: string,
    branchId: string,
    options: { date?: string; printerId?: string } = {}
  ) {
    const body: Record<string, string> = {};

    if (options.date) {
      body.date = options.date;
    }

    if (options.printerId) {
      body.printerId = options.printerId;
    }

    return enqueue(token, `${base(branchId)}/z-report`, body);
  },
};
