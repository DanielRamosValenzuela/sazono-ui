export type QrReceiptDocument = {
  id: string;
  type: string;
  folio: number | string | null;
  status: "PENDING" | "ISSUED" | "REJECTED" | "NEEDS_RETRY" | string;
  hasPdf?: boolean;
};

export type QrReceiptLine = {
  name: string;
  quantity: number;
  totalPrice: string | number;
};

export type QrReceiptPayment = {
  method?: string | null;
  amount: string | number;
};

export type QrReceipt = {
  billId: string;
  restaurantName?: string | null;
  restaurantTaxId?: string | null;
  restaurantTaxIdLabel?: string;
  branchName?: string | null;
  billNumber?: string | number | null;
  paidAt?: string | null;
  lines?: QrReceiptLine[];
  subtotalAmount?: string | number | null;
  tipAmount?: string | number | null;
  totalAmount?: string | number | null;
  payments?: QrReceiptPayment[];
  documents?: QrReceiptDocument[];
};
