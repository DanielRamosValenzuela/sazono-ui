"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ApiError, isApiTimeout } from "@/shared/api/http-client";
import { qrApi } from "@/shared/api/qr-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { getApiErrorCode } from "@/shared/lib/api-error-code";
import { useIdempotencyAttempt } from "@/shared/lib/use-idempotency-attempt";
import { formatMoney } from "@/shared/lib/format";
import type { MenuItemDetail } from "@/shared/types/menu";
import type { QrOrderResponse } from "@/shared/types/order";
import {
  MAX_LINE_QUANTITY,
  getCartLineKey,
  getCartTotal,
  getLineModifierSummary,
  getLineUnitPrice,
  type CartLine,
} from "@/shared/lib/cart";
import { FieldGroup, FieldLabel } from "@/shared/ui/form-controls";
import { BottomSheet } from "@/shared/ui/bottom-sheet";

type CartSheetProps = {
  qrToken: string;
  cart: CartLine[];
  notes: string;
  onNotesChange: (notes: string) => void;
  onStaleMenu: (message?: string) => void;
  onSetQuantity: (
    item: MenuItemDetail,
    quantity: number,
    selectedModifierOptionIds: string[],
    note?: string
  ) => void;
  onClose: () => void;
  onCreated: (order: QrOrderResponse) => void;
};

export function CartSheet({
  qrToken,
  cart,
  notes,
  onNotesChange,
  onStaleMenu,
  onSetQuantity,
  onClose,
  onCreated,
}: CartSheetProps) {
  const t = useTranslations("QrPage");
  const tc = useTranslations("ConfirmActions.qr.qr-place-order");
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const total = getCartTotal(cart);

  const getIdempotencyKey = useIdempotencyAttempt();

  const createOrder = useMutation({
    mutationFn: () => {
      const payload = {
        items: cart.map((line) => ({
          menuItemId: line.item.menuItemId,
          quantity: line.quantity,
          ...(line.selectedModifierOptionIds.length
            ? { modifierOptionIds: line.selectedModifierOptionIds }
            : {}),
          ...(line.note ? { notes: line.note } : {}),
        })),
        notes: notes.trim() === "" ? undefined : notes.trim(),
      };

      return qrApi.createOrder(qrToken, payload, getIdempotencyKey(payload));
    },
    onSuccess: (order) => {
      onCreated(order);
    },
    onError: (error) => {
      if (isApiTimeout(error)) {
        void queryClient.invalidateQueries({ queryKey: ["qr-orders", qrToken] });
        toast.error(t("cart_submitTimeout"));
        return;
      }

      const errorCode = getApiErrorCode(error);

      if (errorCode === "QR_ORDERING_CLOSED" || errorCode === "ITEM_OUT_OF_SCHEDULE") {
        setConfirmOpen(false);
        onStaleMenu(apiErrorMessage(error));

        if (errorCode === "QR_ORDERING_CLOSED") {
          onClose();
        }

        return;
      }

      if (errorCode === "QR_PENDING_ORDERS_LIMIT") {
        setConfirmOpen(false);
        toast.error(t("cart_pendingLimit"));
        return;
      }

      if (
        error instanceof ApiError &&
        [400, 404, 409].includes(error.status)
      ) {
        setConfirmOpen(false);
        onStaleMenu();
        return;
      }

      toast.error(t("cart_submitError"));
    },
  });

  return (
    <BottomSheet onClose={confirmOpen ? () => undefined : onClose} labelledBy="qr-cart-title">
      <h2
        id="qr-cart-title"
        className="font-heading text-2xl font-bold text-foreground"
      >
        {t("cart_title")}
      </h2>

      {cart.length === 0 ? (
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          {t("cart_empty")}
        </p>
      ) : (
        <>
          <ul className="mt-3 divide-y divide-border/60">
            {cart.map((line) => {
              const modifierSummary = getLineModifierSummary(line);
              const unitPrice = getLineUnitPrice(line);
              const lineLabel = modifierSummary
                ? `${line.item.name} (${modifierSummary})`
                : line.item.name;

              return (
              <li
                key={getCartLineKey(line)}
                className="flex items-center gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-medium text-foreground">
                    {line.item.name}
                  </p>
                  {modifierSummary ? (
                    <p className="break-words text-xs text-muted-foreground">
                      {modifierSummary}
                    </p>
                  ) : null}
                  {line.note ? (
                    <p className="break-words text-xs italic text-muted-foreground">
                      {line.note}
                    </p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {formatMoney(unitPrice, "CLP")}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 rounded-full border border-border/80 px-1 py-0.5">
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    className="size-10 sm:size-7"
                    aria-label={t("menu_removeOne", { name: lineLabel })}
                    onClick={() =>
                      onSetQuantity(
                        line.item,
                        line.quantity - 1,
                        line.selectedModifierOptionIds,
                        line.note
                      )
                    }
                  >
                    <Minus />
                  </Button>
                  <span className="min-w-4 text-center text-sm font-semibold tabular-nums text-foreground">
                    {line.quantity}
                  </span>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    className="size-10 sm:size-7"
                    aria-label={t("menu_addOne", { name: lineLabel })}
                    disabled={line.quantity >= MAX_LINE_QUANTITY}
                    onClick={() =>
                      onSetQuantity(
                        line.item,
                        line.quantity + 1,
                        line.selectedModifierOptionIds,
                        line.note
                      )
                    }
                  >
                    <Plus />
                  </Button>
                </div>

                <p className="w-20 text-right text-sm font-semibold tabular-nums text-foreground">
                  {formatMoney(unitPrice * line.quantity, "CLP")}
                </p>
              </li>
              );
            })}
          </ul>

          <FieldGroup className="mt-5">
            <FieldLabel htmlFor="qr-cart-notes">{t("cart_notesLabel")}</FieldLabel>
            <textarea
              id="qr-cart-notes"
              value={notes}
              maxLength={500}
              rows={3}
              placeholder={t("cart_notesPlaceholder")}
              onChange={(event) => onNotesChange(event.target.value)}
              className="flex w-full resize-none rounded-xl border border-input bg-background/85 placeholder:text-muted-foreground px-3 py-2.5 text-sm text-foreground shadow-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </FieldGroup>

          <div className="mt-5 flex items-baseline justify-between border-t border-border/60 pt-4">
            <p className="text-sm font-medium text-muted-foreground">
              {t("cart_total")}
            </p>
            <p className="font-heading text-2xl font-bold text-foreground">
              {formatMoney(total, "CLP")}
            </p>
          </div>
        </>
      )}

      <div className="mt-5 space-y-2">
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={cart.length === 0 || createOrder.isPending}
          onClick={() => setConfirmOpen(true)}
        >
          {createOrder.isPending ? <Spinner /> : null}
          {t("cart_submit")}
        </Button>
        <Button
          type="button"
          size="lg"
          variant="ghost"
          className="w-full"
          onClick={onClose}
        >
          {t("cart_continue")}
        </Button>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={tc("title")}
        description={tc("description")}
        confirmLabel={tc("confirm")}
        tone="primary"
        isPending={createOrder.isPending}
        impact={tc("impact", {
          count: cart.reduce((sum, line) => sum + line.quantity, 0),
          total: formatMoney(total, "CLP"),
        })}
        onConfirm={async () => {
          try {
            await createOrder.mutateAsync();
          } catch {
            return;
          }
        }}
      />
    </BottomSheet>
  );
}
