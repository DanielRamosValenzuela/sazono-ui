"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { billPrintApi } from "@/shared/api/bill-print-api";
import { ApiError } from "@/shared/api/http-client";
import type { ReceiptPrinter } from "@/shared/types/bill-print";

const STORAGE_PREFIX = "sazono-receipt-printer:";

export const RECEIPT_PRINTERS_KEY = ["bill-print", "printers"] as const;

function readStored(branchId: string) {
  try {
    return window.localStorage.getItem(`${STORAGE_PREFIX}${branchId}`);
  } catch {
    return null;
  }
}

function writeStored(branchId: string, printerId: string) {
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${branchId}`, printerId);
  } catch {
    return;
  }
}

export type ReceiptPrintersState = {
  printers: ReceiptPrinter[];
  supported: boolean;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  selectedId: string | undefined;
  select: (printerId: string) => void;
};

export function useReceiptPrinters(
  token: string | null,
  branchId: string | null
): ReceiptPrintersState {
  const query = useQuery({
    queryKey: [...RECEIPT_PRINTERS_KEY, branchId],
    enabled: Boolean(token && branchId),
    staleTime: 60_000,
    retry: false,
    queryFn: () => billPrintApi.listReceiptPrinters(token!, branchId!),
  });
  const [picked, setPicked] = useState<string | null>(null);
  const printers = useMemo(() => query.data ?? [], [query.data]);
  const error = query.error;
  const supported = !(
    error instanceof ApiError &&
    (error.status === 404 || error.status === 403)
  );
  const isError = query.isError && supported;

  const selectedId = useMemo(() => {
    if (printers.length === 0) {
      return undefined;
    }

    if (printers.length === 1) {
      return printers[0].id;
    }

    const wanted = picked ?? (branchId ? readStored(branchId) : null);

    return printers.some((printer) => printer.id === wanted)
      ? (wanted ?? undefined)
      : printers[0].id;
  }, [printers, picked, branchId]);

  const select = useCallback(
    (printerId: string) => {
      setPicked(printerId);

      if (branchId) {
        writeStored(branchId, printerId);
      }
    },
    [branchId]
  );

  const refetch = useCallback(() => {
    void query.refetch();
  }, [query]);

  return {
    printers,
    supported,
    isLoading: query.isLoading,
    isError,
    refetch,
    selectedId,
    select,
  };
}
