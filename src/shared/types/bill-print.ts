export type ReceiptPrinterStatus = "UNKNOWN" | "ONLINE" | "OFFLINE" | "ERROR";

export interface ReceiptPrinter {
  id: string;
  name: string;
  status: ReceiptPrinterStatus;
  transport: string;
}

export interface PrintEnqueueResult {
  jobId: string;
  printerId: string;
  printerName: string;
  printerStatus: ReceiptPrinterStatus;
  displayNumber: string;
  deduplicated: boolean;
}
