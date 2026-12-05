"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import { Link } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/http-client";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import type { PrintEnqueueResult } from "@/shared/types/bill-print";
import { FieldHint, SelectInput } from "@/shared/ui/form-controls";
import type { ReceiptPrintersState } from "../model/use-receipt-printers";

const SENT_MS = 2000;

const REFRESH_CODES = new Set([
  "RECEIPT_PRINTER_REQUIRED",
  "NO_RECEIPT_PRINTER",
  "PRINTER_NOT_FOR_RECEIPTS",
  "PRINTER_NOT_FOUND",
]);

export type PrintAction = {
  key: string;
  label: string;
  icon: ReactNode;
  run: (printerId?: string) => Promise<PrintEnqueueResult>;
  disabled?: boolean;
};

type PrintActionsProps = {
  state: ReceiptPrintersState;
  actions: PrintAction[];
  variant?: "outline" | "default" | "secondary";
  className?: string;
  buttonClassName?: string;
  groupLabel?: string;
};

export function PrintActions({
  state,
  actions,
  variant = "outline",
  className,
  buttonClassName,
  groupLabel,
}: PrintActionsProps) {
  const t = useTranslations("BillPrint");
  const isAdmin = useAdminSessionStore(
    (state) =>
      state.user?.profileType === "staff" &&
      state.user.branchRoles.some((branchRole) => branchRole.role === "ADMIN")
  );
  const hintId = useId();
  const [sentKey, setSentKey] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    []
  );

  const mutation = useMutation({
    mutationFn: (action: PrintAction) => action.run(state.selectedId),
    onSuccess: (result, action) => {
      if (result.deduplicated) {
        toast.info(t("alreadySent", { printer: result.printerName }));
      } else if (
        result.printerStatus === "OFFLINE" ||
        result.printerStatus === "ERROR"
      ) {
        toast.warning(t("sentOffline", { printer: result.printerName }));
      } else {
        toast.success(t("sent", { printer: result.printerName }));
      }

      setSentKey(action.key);

      if (timer.current) {
        clearTimeout(timer.current);
      }

      timer.current = setTimeout(() => setSentKey(null), SENT_MS);
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        error.code &&
        REFRESH_CODES.has(error.code)
      ) {
        state.refetch();
      }

      toast.error(apiErrorMessage(error, t("errors.generic")));
    },
  });

  if (!state.supported) {
    return null;
  }

  if (state.isLoading) {
    return <Skeleton className="h-11 w-full rounded-full" />;
  }

  const noPrinter = !state.isError && state.printers.length === 0;
  const blocked = state.isError || noPrinter;
  const hint = state.isError
    ? t("printersError")
    : noPrinter
      ? t("noPrinter")
      : null;

  return (
    <div
      role="group"
      aria-label={groupLabel ?? t("group")}
      className={cn("space-y-2", className)}
    >
      {state.printers.length > 1 ? (
        <SelectInput
          aria-label={t("printer")}
          value={state.selectedId ?? ""}
          onChange={(event) => state.select(event.target.value)}
        >
          {state.printers.map((printer) => (
            <option key={printer.id} value={printer.id}>
              {printer.name}
            </option>
          ))}
        </SelectInput>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {actions.map((action) => {
          const pending =
            mutation.isPending && mutation.variables?.key === action.key;
          const sent = sentKey === action.key;
          const inactive = Boolean(action.disabled) || mutation.isPending || sent;

          return (
            <Button
              key={action.key}
              type="button"
              variant={variant}
              aria-disabled={blocked || undefined}
              aria-describedby={hint ? hintId : undefined}
              disabled={inactive}
              className={cn(
                "min-h-11 w-full sm:w-auto",
                blocked && "opacity-50",
                buttonClassName
              )}
              onClick={() => {
                if (state.isError) {
                  state.refetch();
                  return;
                }

                if (blocked) {
                  return;
                }

                mutation.mutate(action);
              }}
            >
              {pending ? (
                <Spinner />
              ) : sent ? (
                <Check aria-hidden="true" />
              ) : (
                action.icon
              )}
              {sent ? t("sentLabel") : action.label}
            </Button>
          );
        })}
      </div>

      {hint ? (
        <FieldHint id={hintId} role={state.isError ? "alert" : undefined}>
          {hint}
          {noPrinter && isAdmin ? (
            <>
              {" "}
              <Link
                href="/admin/impresion"
                className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline pointer-fine:min-h-0"
              >
                {t("noPrinterAdmin")}
              </Link>
            </>
          ) : null}
        </FieldHint>
      ) : null}
    </div>
  );
}
