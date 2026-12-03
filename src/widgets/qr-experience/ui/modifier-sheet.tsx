"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  CART_LINE_MAX_QUANTITY,
  CART_LINE_NOTE_MAX_LENGTH,
  getGroupEffectiveMin,
  getSelectionUnitPrice,
  isModifierSelectionValid,
  toggleModifierOption,
} from "@/shared/lib/cart";
import { formatMoney } from "@/shared/lib/format";
import type { MenuItemDetail, ModifierGroup } from "@/shared/types/menu";
import { BottomSheet } from "@/shared/ui/bottom-sheet";
import { FieldGroup, FieldLabel, TextInput } from "@/shared/ui/form-controls";
import { ModifierGroupsPicker } from "@/shared/ui/modifier-groups-picker";

type ModifierSheetProps = {
  item: MenuItemDetail;
  onConfirm: (
    item: MenuItemDetail,
    selectedModifierOptionIds: string[],
    quantity: number,
    note: string,
  ) => void;
  onClose: () => void;
};

export function ModifierSheet({
  item,
  onConfirm,
  onClose,
}: ModifierSheetProps) {
  const t = useTranslations("QrPage");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");

  const canConfirm = isModifierSelectionValid(item, selectedIds);
  const unitPrice = getSelectionUnitPrice(item, selectedIds);

  const describeGroup = (group: ModifierGroup) => {
    const min = getGroupEffectiveMin(group);
    const max = group.maxSelect;

    if (max !== null && min === max) {
      return t("modifier_chooseExact", { count: min });
    }

    if (max !== null && min > 0) {
      return t("modifier_chooseRange", { min, max });
    }

    if (max !== null) {
      return t("modifier_chooseUpTo", { max });
    }

    return min > 0
      ? t("modifier_chooseAtLeast", { min })
      : t("modifier_optional");
  };

  return (
    <BottomSheet onClose={onClose} labelledBy="qr-modifier-title">
      <h2
        id="qr-modifier-title"
        className="pr-8 font-heading text-2xl font-bold text-foreground"
      >
        {item.name}
      </h2>
      {item.description ? (
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {item.description}
        </p>
      ) : null}

      <div className="mt-4 space-y-4">
        <ModifierGroupsPicker
          item={item}
          selectedIds={selectedIds}
          onToggle={(group, optionId) =>
            setSelectedIds((current) =>
              toggleModifierOption(group, current, optionId),
            )
          }
          requiredLabel={t("modifier_required")}
          unavailableLabel={t("modifier_unavailable")}
          missingLabel={t("modifier_missing")}
          describeGroup={describeGroup}
        />
      </div>

      <FieldGroup className="mt-5">
        <FieldLabel htmlFor="qr-modifier-note">
          {t("modifier_noteLabel")}
        </FieldLabel>
        <TextInput
          id="qr-modifier-note"
          value={note}
          maxLength={CART_LINE_NOTE_MAX_LENGTH}
          placeholder={t("modifier_notePlaceholder")}
          onChange={(event) => setNote(event.target.value)}
        />
      </FieldGroup>

      <div className="sticky bottom-0 -mx-5 mt-5 border-t border-border/70 bg-card px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3">
          <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-border/80 px-1 py-0.5">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              className="size-10 rounded-full"
              aria-label={t("menu_removeOne", { name: item.name })}
              disabled={quantity <= 1}
              onClick={() => setQuantity((current) => Math.max(1, current - 1))}
            >
              <Minus />
            </Button>
            <span
              aria-live="polite"
              className="min-w-6 text-center text-sm font-semibold tabular-nums text-foreground"
            >
              {quantity}
            </span>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              className="size-10 rounded-full"
              aria-label={t("menu_addOne", { name: item.name })}
              disabled={quantity >= CART_LINE_MAX_QUANTITY}
              onClick={() =>
                setQuantity((current) =>
                  Math.min(CART_LINE_MAX_QUANTITY, current + 1),
                )
              }
            >
              <Plus />
            </Button>
          </div>
          <Button
            type="button"
            size="lg"
            className="flex-1 rounded-xl"
            disabled={!canConfirm}
            onClick={() => onConfirm(item, selectedIds, quantity, note.trim())}
          >
            <Plus data-icon="inline-start" />
            {t("modifier_add", {
              price: formatMoney(unitPrice * quantity, "CLP"),
            })}
          </Button>
        </div>
        {!canConfirm ? (
          <p
            role="status"
            className="mt-2 text-center text-xs text-muted-foreground"
          >
            {t("modifier_completeRequired")}
          </p>
        ) : null}
      </div>
    </BottomSheet>
  );
}
