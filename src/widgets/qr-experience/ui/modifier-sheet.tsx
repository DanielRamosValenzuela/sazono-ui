"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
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
import {
  FieldGroup,
  FieldLabel,
  NumberStepper,
  TextInput,
} from "@/shared/ui/form-controls";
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

  const footer = (
    <>
      <div className="flex items-center gap-3">
        <NumberStepper
          value={quantity}
          min={1}
          max={CART_LINE_MAX_QUANTITY}
          onChange={setQuantity}
          decrementLabel={t("menu_removeOne", { name: item.name })}
          incrementLabel={t("menu_addOne", { name: item.name })}
        />
        <Button
          type="button"
          size="lg"
          className="flex-1"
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
    </>
  );

  return (
    <BottomSheet
      onClose={onClose}
      labelledBy="qr-modifier-title"
      footer={footer}
    >
      <h2
        id="qr-modifier-title"
        className="break-words pr-8 font-heading text-2xl font-bold text-foreground"
      >
        {item.name}
      </h2>
      {item.description ? (
        <p className="mt-1 break-words text-sm leading-6 text-muted-foreground">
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
    </BottomSheet>
  );
}
