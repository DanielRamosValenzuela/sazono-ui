"use client";

import { useId, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { ChevronDown, ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { useMenuAvailability } from "@/features/menu-availability/model/use-menu-availability";
import { AvailabilitySwitch } from "@/features/menu-availability/ui/availability-switch";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { ApiError } from "@/shared/api/http-client";
import { menusApi } from "@/shared/api/menus-api";
import { formatMoney } from "@/shared/lib/format";
import { translatedName } from "@/shared/lib/localize-menu";
import { validateImageFile } from "@/shared/lib/image-upload";
import {
  resizeImageForUpload,
  UPLOAD_IMAGE_MAX_BYTES,
} from "@/shared/lib/resize-image";
import type {
  MenuItemDetail,
  ModifierGroup,
  ModifierOption,
  ModifierSelectionType,
} from "@/shared/types/menu";
import {
  CheckboxRow,
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { FieldError } from "./studio-primitives";
import { useMenuDeletes } from "./use-menu-deletes";
import { isValidPriceDelta } from "./menu-validation";
import {
  MODIFIER_TRANSLATION_MAX_LENGTH,
  ModifierTranslationInput,
} from "./modifier-translation-input";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

type ModifierGroupsEditorProps = {
  branchId: string;
  accessToken: string;
  item: MenuItemDetail;
  targetLocale: string;
};

const SELECTION_TYPES: ModifierSelectionType[] = ["ONE", "MANY"];
const MODIFIER_MAX_DEPTH = 3;
const MODIFIER_NAME_MAX_LENGTH = 120;
const SEARCH_THRESHOLD = 5;
const WHOLE_NUMBER = /^\d+$/;

function toWholeAmount(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? String(Math.trunc(parsed)) : value;
}

class TranslationSaveError extends Error {
  constructor(readonly original: unknown) {
    super("translation-save-failed");
  }
}

async function syncTranslation(
  current: string,
  next: string,
  upsert: (name: string) => Promise<unknown>,
  remove: () => Promise<unknown>,
) {
  const trimmed = next.trim();

  if (trimmed === current) {
    return;
  }

  try {
    if (trimmed) {
      await upsert(trimmed);
    } else {
      await remove();
    }
  } catch (error) {
    throw new TranslationSaveError(error);
  }
}

type GroupFormValues = {
  name: string;
  selectionType: ModifierSelectionType;
  isRequired: boolean;
  minSelect: number;
  maxSelect: number | null;
};

const EMPTY_GROUP: GroupFormValues = {
  name: "",
  selectionType: "ONE",
  isRequired: false,
  minSelect: 0,
  maxSelect: null,
};

type GroupFormErrors = {
  name?: string;
  minSelect?: string;
  maxSelect?: string;
};

function GroupForm({
  idPrefix,
  initial,
  pending,
  submitLabel,
  serverError,
  translation,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  initial: GroupFormValues;
  pending: boolean;
  submitLabel: string;
  serverError?: string | null;
  translation?: { locale: string; initialName: string };
  onSubmit: (values: GroupFormValues, translatedName: string) => void;
  onCancel?: () => void;
}) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("MenuStudio");
  const [name, setName] = useState(initial.name);
  const [selectionType, setSelectionType] = useState<ModifierSelectionType>(
    initial.selectionType,
  );
  const [isRequired, setIsRequired] = useState(initial.isRequired);
  const [minSelect, setMinSelect] = useState(
    initial.minSelect > 0 ? String(initial.minSelect) : "",
  );
  const [maxSelect, setMaxSelect] = useState(
    initial.selectionType === "MANY" && initial.maxSelect !== null
      ? String(initial.maxSelect)
      : "",
  );
  const [errors, setErrors] = useState<GroupFormErrors>({});
  const [translatedName, setTranslatedName] = useState(
    translation?.initialName ?? "",
  );
  const [translationError, setTranslationError] = useState<string>();

  const handleSubmit = () => {
    const nextErrors: GroupFormErrors = {};
    const trimmedName = name.trim();
    const trimmedTranslation = translatedName.trim();
    const nextTranslationError =
      translation &&
      trimmedTranslation.length > MODIFIER_TRANSLATION_MAX_LENGTH
        ? t("fieldMaxLength", { max: MODIFIER_TRANSLATION_MAX_LENGTH })
        : undefined;

    if (!trimmedName) {
      nextErrors.name = t("fieldRequired");
    } else if (trimmedName.length > MODIFIER_NAME_MAX_LENGTH) {
      nextErrors.name = t("fieldMaxLength", { max: MODIFIER_NAME_MAX_LENGTH });
    }

    let min = 0;
    let max: number | null = 1;

    if (selectionType === "MANY") {
      const minText = minSelect.trim();
      const maxText = maxSelect.trim();
      max = null;

      if (minText) {
        if (WHOLE_NUMBER.test(minText)) {
          min = Number(minText);
        } else {
          nextErrors.minSelect = t("modifierNumberInvalid");
        }
      }

      if (maxText) {
        if (WHOLE_NUMBER.test(maxText) && Number(maxText) > 0) {
          max = Number(maxText);
        } else {
          nextErrors.maxSelect = t("modifierNumberInvalid");
        }
      }

      if (
        !nextErrors.minSelect &&
        !nextErrors.maxSelect &&
        max !== null &&
        min > max
      ) {
        nextErrors.maxSelect = t("modifierMinMaxInvalid");
      }
    }

    setErrors(nextErrors);
    setTranslationError(nextTranslationError);

    if (Object.keys(nextErrors).length > 0 || nextTranslationError) {
      return;
    }

    onSubmit(
      {
        name: trimmedName,
        selectionType,
        isRequired,
        minSelect: min,
        maxSelect: max,
      },
      trimmedTranslation,
    );
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        handleSubmit();
      }}
      className="grid gap-3 rounded-xl border border-border/70 bg-card p-3 sm:grid-cols-2"
    >
      <FieldGroup>
        <FieldLabel htmlFor={`${idPrefix}-name`}>
          {t("modifierGroupNameLabel")}
        </FieldLabel>
        <TextInput
          id={`${idPrefix}-name`}
          value={name}
          maxLength={MODIFIER_NAME_MAX_LENGTH}
          disabled={pending}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? `${idPrefix}-name-error` : undefined}
          onChange={(event) => setName(event.target.value)}
          placeholder={t("modifierGroupNamePlaceholder")}
        />
        <FieldError id={`${idPrefix}-name-error`} message={errors.name} />
      </FieldGroup>
      {translation ? (
        <ModifierTranslationInput
          id={`${idPrefix}-translation`}
          className="sm:col-span-2"
          locale={translation.locale}
          value={translatedName}
          disabled={pending}
          error={translationError}
          onChange={(value) => {
            setTranslatedName(value);
            setTranslationError(undefined);
          }}
        />
      ) : null}
      <FieldGroup>
        <FieldLabel htmlFor={`${idPrefix}-type`}>
          {t("modifierGroupTypeLabel")}
        </FieldLabel>
        <SelectInput
          id={`${idPrefix}-type`}
          value={selectionType}
          disabled={pending}
          onChange={(event) =>
            setSelectionType(event.target.value as ModifierSelectionType)
          }
        >
          {SELECTION_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`modifierSelectionType_${type}`)}
            </option>
          ))}
        </SelectInput>
        {selectionType === "ONE" ? (
          <FieldHint>{t("modifierOneHint")}</FieldHint>
        ) : null}
      </FieldGroup>
      {selectionType === "MANY" ? (
        <>
          <FieldGroup>
            <FieldLabel htmlFor={`${idPrefix}-min`}>
              {t("modifierMinLabel")}
            </FieldLabel>
            <TextInput
              id={`${idPrefix}-min`}
              inputMode="numeric"
              value={minSelect}
              disabled={pending}
              placeholder="0"
              aria-invalid={Boolean(errors.minSelect)}
              aria-describedby={
                errors.minSelect ? `${idPrefix}-min-error` : undefined
              }
              onChange={(event) => setMinSelect(event.target.value)}
            />
            <FieldError
              id={`${idPrefix}-min-error`}
              message={errors.minSelect}
            />
          </FieldGroup>
          <FieldGroup>
            <FieldLabel htmlFor={`${idPrefix}-max`}>
              {t("modifierMaxLabel")}
            </FieldLabel>
            <TextInput
              id={`${idPrefix}-max`}
              inputMode="numeric"
              value={maxSelect}
              disabled={pending}
              aria-invalid={Boolean(errors.maxSelect)}
              aria-describedby={
                errors.maxSelect ? `${idPrefix}-max-error` : undefined
              }
              onChange={(event) => setMaxSelect(event.target.value)}
            />
            <FieldError
              id={`${idPrefix}-max-error`}
              message={errors.maxSelect}
            />
            <FieldHint>{t("modifierMaxHint")}</FieldHint>
          </FieldGroup>
        </>
      ) : null}
      <CheckboxRow className="sm:col-span-2">
        <input
          type="checkbox"
          className="cursor-pointer"
          checked={isRequired}
          disabled={pending}
          onChange={(event) => setIsRequired(event.target.checked)}
        />
        <span>{t("modifierGroupRequiredLabel")}</span>
      </CheckboxRow>
      <FieldHint className="sm:col-span-2">
        {t("modifierChangesAllMenus")}
      </FieldHint>
      {serverError ? (
        <p role="alert" className="text-sm text-destructive sm:col-span-2">
          {serverError}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button
          type="submit"
          title={viewAsLock.title}
          size="sm"
          className="min-h-11"
          disabled={pending || viewAsLock.locked}
        >
          {pending ? <Spinner /> : null}
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="min-h-11 rounded-full"
            disabled={pending}
            onClick={onCancel}
          >
            {t("itemCancel")}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function ModifierGroupBlock({
  group,
  depth,
  branchId,
  accessToken,
  targetLocale,
  onChanged,
}: {
  group: ModifierGroup;
  depth: number;
  branchId: string;
  accessToken: string;
  targetLocale: string;
  onChanged: () => unknown;
}) {
  const t = useTranslations("MenuStudio");
  const deletes = useMenuDeletes(accessToken);
  const [isAddingOption, setIsAddingOption] = useState(false);
  const [isEditingGroup, setIsEditingGroup] = useState(false);
  const [optionName, setOptionName] = useState("");
  const [optionPrice, setOptionPrice] = useState("0");
  const [optionErrors, setOptionErrors] = useState<{
    name?: string;
    price?: string;
  }>({});

  let ruleSummary: string | null = null;
  if (group.selectionType === "MANY") {
    if (group.minSelect > 0 && group.maxSelect !== null) {
      ruleSummary = t("modifierRuleRange", {
        min: group.minSelect,
        max: group.maxSelect,
      });
    } else if (group.maxSelect !== null) {
      ruleSummary = t("modifierRuleUpTo", { max: group.maxSelect });
    } else if (group.minSelect > 0) {
      ruleSummary = t("modifierRuleAtLeast", { min: group.minSelect });
    }
  }

  const createOptionMutation = useMutation({
    mutationFn: () =>
      menusApi.createModifierOption(accessToken, group.modifierGroupId, {
        name: optionName.trim(),
        priceDelta: optionPrice.trim() || "0",
      }),
    onSuccess: () => {
      setOptionName("");
      setOptionPrice("0");
      setIsAddingOption(false);
      onChanged();
    },
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, t("modifierOptionCreateError")),
      );
    },
  });

  const groupTranslation = group.translations
    ? translatedName(group.translations, targetLocale)
    : undefined;

  const updateGroupMutation = useMutation({
    mutationFn: async ({
      values,
      translatedName: nextTranslation,
    }: {
      values: GroupFormValues;
      translatedName: string;
    }) => {
      const updated = await menusApi.updateModifierGroup(
        accessToken,
        group.modifierGroupId,
        {
          name: values.name,
          selectionType: values.selectionType,
          isRequired: values.isRequired,
          ...(values.minSelect !== group.minSelect
            ? { minSelect: values.minSelect }
            : {}),
          ...(values.maxSelect !== group.maxSelect
            ? { maxSelect: values.maxSelect }
            : {}),
        },
      );

      if (group.translations !== undefined) {
        await syncTranslation(
          groupTranslation ?? "",
          nextTranslation,
          (name) =>
            menusApi.upsertModifierGroupTranslation(
              accessToken,
              group.modifierGroupId,
              targetLocale,
              { name },
            ),
          () =>
            menusApi.deleteModifierGroupTranslation(
              accessToken,
              group.modifierGroupId,
              targetLocale,
            ),
        );
      }

      return updated;
    },
    onSuccess: (updated) => {
      setIsEditingGroup(false);
      toast.success(t("modifierGroupUpdateSuccess", { name: updated.name }));
    },
    onError: (error) => {
      if (error instanceof TranslationSaveError) {
        toast.error(
          apiErrorMessage(error.original, t("modifierTranslationError")),
        );
      } else if (!(error instanceof ApiError && error.status === 400)) {
        toast.error(apiErrorMessage(error, t("modifierGroupUpdateError")));
      }
    },
    onSettled: async () => {
      await onChanged();
    },
  });

  const submitOption = () => {
    const nextErrors: { name?: string; price?: string } = {};
    const trimmedName = optionName.trim();
    const trimmedPrice = optionPrice.trim() || "0";

    if (!trimmedName) {
      nextErrors.name = t("fieldRequired");
    } else if (trimmedName.length > MODIFIER_NAME_MAX_LENGTH) {
      nextErrors.name = t("fieldMaxLength", { max: MODIFIER_NAME_MAX_LENGTH });
    }

    if (!isValidPriceDelta(trimmedPrice)) {
      nextErrors.price = t("modifierPriceInvalid");
    }

    setOptionErrors(nextErrors);

    if (Object.keys(nextErrors).length === 0) {
      createOptionMutation.mutate();
    }
  };

  return (
    <div>
      {depth > 1 ? (
        <p className="text-xs font-medium text-foreground">
          {group.name}{" "}
          <span className="font-normal text-muted-foreground">
            ({t(`modifierSelectionType_${group.selectionType}`)},{" "}
            {group.isRequired
              ? t("modifierGroupRequiredLabel")
              : t("modifierOptionalLabel")}
            {ruleSummary ? `, ${ruleSummary}` : ""})
          </span>
          {groupTranslation ? (
            <span className="mt-0.5 block break-words text-xs font-normal text-muted-foreground">
              {t("modifierTranslatedAs", {
                locale: targetLocale,
                name: groupTranslation,
              })}
            </span>
          ) : null}
        </p>
      ) : ruleSummary ? (
        <p className="text-xs text-muted-foreground">{ruleSummary}</p>
      ) : null}

      {isEditingGroup ? (
        <div className="mt-2">
          <GroupForm
            idPrefix={`edit-group-${group.modifierGroupId}`}
            initial={group}
            pending={updateGroupMutation.isPending}
            submitLabel={t("modifierGroupSave")}
            serverError={
              updateGroupMutation.error
                ? updateGroupMutation.error instanceof TranslationSaveError
                  ? apiErrorMessage(
                      updateGroupMutation.error.original,
                      t("modifierTranslationError"),
                    )
                  : apiErrorMessage(
                      updateGroupMutation.error,
                      t("modifierGroupUpdateError"),
                    )
                : null
            }
            translation={
              group.translations !== undefined
                ? {
                    locale: targetLocale,
                    initialName: groupTranslation ?? "",
                  }
                : undefined
            }
            onSubmit={(values, nextTranslation) =>
              updateGroupMutation.mutate({
                values,
                translatedName: nextTranslation,
              })
            }
            onCancel={() => {
              updateGroupMutation.reset();
              setIsEditingGroup(false);
            }}
          />
        </div>
      ) : (
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="min-h-11 rounded-full"
            onClick={() => setIsEditingGroup(true)}
          >
            <Pencil className="size-3.5" />
            {t("modifierGroupEdit")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="min-h-11 rounded-full text-destructive hover:text-destructive"
            disabled={deletes.busyId === group.modifierGroupId}
            onClick={() => void deletes.deleteGroup(group)}
          >
            {deletes.busyId === group.modifierGroupId ? (
              <Spinner />
            ) : (
              <Trash2 className="size-3.5" />
            )}
            {t("modifierGroupDeleteAction")}
          </Button>
          {deletes.dialog}
        </div>
      )}

      {group.options.length > 0 ? (
        <ul className="mt-2 space-y-3">
          {group.options.map((option) => (
            <ModifierOptionRow
              key={option.modifierOptionId}
              option={option}
              groupName={group.name}
              depth={depth}
              branchId={branchId}
              accessToken={accessToken}
              targetLocale={targetLocale}
              onChanged={onChanged}
            />
          ))}
        </ul>
      ) : null}

      {isAddingOption ? (
        <div className="mt-2 flex flex-wrap items-start gap-2">
          <FieldGroup className="min-w-32 flex-1">
            <FieldLabel htmlFor={`new-option-name-${group.modifierGroupId}`}>
              {t("modifierOptionNameLabel")}
            </FieldLabel>
            <TextInput
              id={`new-option-name-${group.modifierGroupId}`}
              value={optionName}
              maxLength={MODIFIER_NAME_MAX_LENGTH}
              aria-invalid={Boolean(optionErrors.name)}
              aria-describedby={
                optionErrors.name
                  ? `new-option-name-error-${group.modifierGroupId}`
                  : undefined
              }
              onChange={(event) => setOptionName(event.target.value)}
            />
            <FieldError
              id={`new-option-name-error-${group.modifierGroupId}`}
              message={optionErrors.name}
            />
          </FieldGroup>
          <FieldGroup className="w-28">
            <FieldLabel htmlFor={`new-option-price-${group.modifierGroupId}`}>
              {t("modifierOptionPriceLabel")}
            </FieldLabel>
            <TextInput
              id={`new-option-price-${group.modifierGroupId}`}
              inputMode="numeric"
              value={optionPrice}
              aria-invalid={Boolean(optionErrors.price)}
              aria-describedby={
                optionErrors.price
                  ? `new-option-price-error-${group.modifierGroupId}`
                  : undefined
              }
              onChange={(event) => setOptionPrice(event.target.value)}
            />
            <FieldError
              id={`new-option-price-error-${group.modifierGroupId}`}
              message={optionErrors.price}
            />
          </FieldGroup>
          <div className="flex gap-2 pt-7">
            <Button
              type="button"
              size="sm"
              className="min-h-11"
              disabled={createOptionMutation.isPending}
              onClick={submitOption}
            >
              {createOptionMutation.isPending ? <Spinner /> : null}
              {t("modifierOptionCreateSubmit")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="min-h-11"
              onClick={() => {
                setIsAddingOption(false);
                setOptionErrors({});
              }}
            >
              {t("itemCancel")}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="mt-1 min-h-11"
          onClick={() => {
            setIsAddingOption(true);
            setOptionName("");
            setOptionPrice("0");
            setOptionErrors({});
          }}
        >
          <Plus className="size-3.5" />
          {t("modifierAddOption")}
        </Button>
      )}
    </div>
  );
}

function ModifierOptionRow({
  option,
  groupName,
  depth,
  branchId,
  accessToken,
  targetLocale,
  onChanged,
}: {
  option: ModifierOption;
  groupName: string;
  depth: number;
  branchId: string;
  accessToken: string;
  targetLocale: string;
  onChanged: () => unknown;
}) {
  const t = useTranslations("MenuStudio");
  const tc = useTranslations("ConfirmActions.menu.menu-option-image-remove");
  const deletes = useMenuDeletes(accessToken);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [isPreparing, setPreparing] = useState(false);
  const [showChildren, setShowChildren] = useState(false);
  const [showNewChild, setShowNewChild] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(option.name);
  const [draftPrice, setDraftPrice] = useState(
    toWholeAmount(option.priceDelta),
  );
  const [editErrors, setEditErrors] = useState<{
    name?: string;
    price?: string;
    translation?: string;
  }>({});
  const optionTranslation =
    option.translations !== undefined
      ? translatedName(option.translations, targetLocale)
      : undefined;
  const [draftTranslated, setDraftTranslated] = useState(
    optionTranslation ?? "",
  );
  const panelId = useId();
  const fieldId = useId();
  const isSaved = Boolean(option.modifierOptionId);
  const childGroups = option.childGroups ?? [];
  const canNest = depth < MODIFIER_MAX_DEPTH;
  const isAvailable = option.isAvailable;

  const createChildMutation = useMutation({
    mutationFn: (values: GroupFormValues) =>
      menusApi.createModifierGroup(accessToken, {
        branchId,
        name: values.name,
        selectionType: values.selectionType,
        isRequired: values.isRequired,
        parentOptionId: option.modifierOptionId,
        ...(values.selectionType === "ONE" ? { maxSelect: 1 } : {}),
        ...(values.selectionType === "MANY"
          ? {
              minSelect: values.minSelect,
              ...(values.maxSelect !== null
                ? { maxSelect: values.maxSelect }
                : {}),
            }
          : {}),
      }),
    onSuccess: (group) => {
      setShowNewChild(false);
      onChanged();
      toast.success(t("modifierGroupCreateSuccess", { name: group.name }));
    },
    onError: (error) => {
      if (!(error instanceof ApiError && error.status === 400)) {
        toast.error(apiErrorMessage(error, t("modifierGroupCreateError")));
      }
    },
  });

  const updateOptionMutation = useMutation({
    mutationFn: async ({
      translatedName: nextTranslation,
      ...payload
    }: {
      name?: string;
      priceDelta?: string;
      translatedName: string;
    }) => {
      await menusApi.updateModifierOption(
        accessToken,
        option.modifierOptionId,
        payload,
      );

      if (option.translations !== undefined) {
        await syncTranslation(
          optionTranslation ?? "",
          nextTranslation,
          (name) =>
            menusApi.upsertModifierOptionTranslation(
              accessToken,
              option.modifierOptionId,
              targetLocale,
              { name },
            ),
          () =>
            menusApi.deleteModifierOptionTranslation(
              accessToken,
              option.modifierOptionId,
              targetLocale,
            ),
        );
      }
    },
    onSuccess: () => {
      setIsEditing(false);
    },
    onError: (error) => {
      toast.error(
        error instanceof TranslationSaveError
          ? apiErrorMessage(error.original, t("modifierTranslationError"))
          : apiErrorMessage(error, t("modifierOptionUpdateError")),
      );
    },
    onSettled: async () => {
      await onChanged();
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) =>
      menusApi.uploadModifierOptionImage(
        accessToken,
        option.modifierOptionId,
        file,
      ),
    onSuccess: () => {
      setFailed(false);
      onChanged();
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError && error.status === 413
          ? t("imageTooLargeError")
          : apiErrorMessage(error, t("optionImageUploadError")),
      );
    },
  });

  const removeMutation = useMutation({
    mutationFn: () =>
      menusApi.removeModifierOptionImage(accessToken, option.modifierOptionId),
    onSuccess: onChanged,
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, t("optionImageRemoveError")),
      );
    },
  });

  const handleFile = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    if (validateImageFile(file) === "type") {
      toast.error(t("optionImageTypeError"));
      return;
    }
    setPreparing(true);
    const prepared = await resizeImageForUpload(file);
    setPreparing(false);
    if (prepared.size > UPLOAD_IMAGE_MAX_BYTES) {
      toast.error(t("optionImageSizeError"));
      return;
    }
    uploadMutation.mutate(prepared);
  };

  const saveEdit = () => {
    const nextErrors: {
      name?: string;
      price?: string;
      translation?: string;
    } = {};
    const trimmedName = draftName.trim();
    const trimmedPrice = draftPrice.trim();
    const trimmedTranslation = draftTranslated.trim();

    if (!trimmedName) {
      nextErrors.name = t("fieldRequired");
    } else if (trimmedName.length > MODIFIER_NAME_MAX_LENGTH) {
      nextErrors.name = t("fieldMaxLength", { max: MODIFIER_NAME_MAX_LENGTH });
    }

    if (!isValidPriceDelta(trimmedPrice)) {
      nextErrors.price = t("modifierPriceInvalid");
    }

    if (
      option.translations !== undefined &&
      trimmedTranslation.length > MODIFIER_TRANSLATION_MAX_LENGTH
    ) {
      nextErrors.translation = t("fieldMaxLength", {
        max: MODIFIER_TRANSLATION_MAX_LENGTH,
      });
    }

    setEditErrors(nextErrors);

    if (Object.keys(nextErrors).length === 0) {
      updateOptionMutation.mutate({
        name: trimmedName,
        priceDelta: trimmedPrice,
        translatedName: trimmedTranslation,
      });
    }
  };

  const availability = useMenuAvailability(accessToken);
  const busy =
    isPreparing || uploadMutation.isPending || removeMutation.isPending;
  const hasImage = Boolean(option.imageUrl) && !failed;

  return (
    <li className="text-xs text-muted-foreground">
      <div className="flex items-start gap-2">
        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-background/50">
          {hasImage ? (
            <Image
              src={option.imageUrl as string}
              alt={option.name}
              width={40}
              height={40}
              loading="lazy"
              onError={() => setFailed(true)}
              className="size-10 object-cover"
            />
          ) : (
            <ImageIcon aria-hidden className="size-4" />
          )}
        </span>
        {isEditing ? (
          <div className="flex min-w-0 flex-1 flex-wrap items-start gap-2">
            <FieldGroup className="min-w-32 flex-1">
              <FieldLabel htmlFor={`${fieldId}-name`}>
                {t("modifierOptionNameLabel")}
              </FieldLabel>
              <TextInput
                id={`${fieldId}-name`}
                value={draftName}
                maxLength={MODIFIER_NAME_MAX_LENGTH}
                disabled={updateOptionMutation.isPending}
                aria-invalid={Boolean(editErrors.name)}
                aria-describedby={
                  editErrors.name ? `${fieldId}-name-error` : undefined
                }
                onChange={(event) => setDraftName(event.target.value)}
              />
              <FieldError
                id={`${fieldId}-name-error`}
                message={editErrors.name}
              />
            </FieldGroup>
            <FieldGroup className="w-28">
              <FieldLabel htmlFor={`${fieldId}-price`}>
                {t("modifierOptionPriceLabel")}
              </FieldLabel>
              <TextInput
                id={`${fieldId}-price`}
                inputMode="numeric"
                value={draftPrice}
                disabled={updateOptionMutation.isPending}
                aria-invalid={Boolean(editErrors.price)}
                aria-describedby={
                  editErrors.price ? `${fieldId}-price-error` : undefined
                }
                onChange={(event) => setDraftPrice(event.target.value)}
              />
              <FieldError
                id={`${fieldId}-price-error`}
                message={editErrors.price}
              />
            </FieldGroup>
            {option.translations !== undefined ? (
              <ModifierTranslationInput
                id={`${fieldId}-translation`}
                locale={targetLocale}
                value={draftTranslated}
                disabled={updateOptionMutation.isPending}
                error={editErrors.translation}
                className="w-full basis-full"
                onChange={(value) => {
                  setDraftTranslated(value);
                  setEditErrors((current) => ({
                    ...current,
                    translation: undefined,
                  }));
                }}
              />
            ) : null}
            <div
              className={cn(
                "flex gap-2",
                option.translations === undefined && "pt-7",
              )}
            >
              <Button
                type="button"
                size="sm"
                className="min-h-11 rounded-full"
                disabled={updateOptionMutation.isPending}
                onClick={saveEdit}
              >
                {updateOptionMutation.isPending ? <Spinner /> : null}
                {t("modifierOptionSave")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="min-h-11 rounded-full"
                disabled={updateOptionMutation.isPending}
                onClick={() => {
                  setIsEditing(false);
                  setEditErrors({});
                }}
              >
                {t("itemCancel")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "break-words text-sm text-foreground",
                !isAvailable && "text-muted-foreground line-through",
              )}
            >
              {option.name}
            </p>
            {optionTranslation ? (
              <p className="break-words text-xs text-muted-foreground">
                {t("modifierTranslatedAs", {
                  locale: targetLocale,
                  name: optionTranslation,
                })}
              </p>
            ) : null}
            <p className="flex flex-wrap items-center gap-2">
              <span>{formatMoney(option.priceDelta, "CLP")}</span>
              {!isAvailable ? (
                <Badge variant="secondary">
                  {t("modifierOptionUnavailableBadge")}
                </Badge>
              ) : null}
            </p>
          </div>
        )}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {!isEditing ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-h-11 rounded-full"
            aria-label={t("modifierOptionEditAria", { name: option.name })}
            onClick={() => {
              setDraftName(option.name);
              setDraftPrice(toWholeAmount(option.priceDelta));
              setDraftTranslated(optionTranslation ?? "");
              setEditErrors({});
              setIsEditing(true);
            }}
          >
            <Pencil className="size-3.5" />
            {t("modifierOptionEdit")}
          </Button>
        ) : null}
        {isSaved && !isEditing ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="min-h-11 rounded-full text-destructive hover:text-destructive"
            aria-label={t("modifierOptionDeleteAction", { name: option.name })}
            disabled={deletes.busyId === option.modifierOptionId}
            onClick={() =>
              void deletes.deleteOption({
                modifierOptionId: option.modifierOptionId,
                name: option.name,
                groupName,
                hasChildGroups: childGroups.length > 0,
              })
            }
          >
            {deletes.busyId === option.modifierOptionId ? (
              <Spinner />
            ) : (
              <Trash2 className="size-3.5" />
            )}
          </Button>
        ) : null}
        {deletes.dialog}
        {isSaved ? (
          <span className="inline-flex min-h-11 items-center gap-2 font-medium text-foreground">
            <AvailabilitySwitch
              checked={option.isAvailable}
              disabled={availability.pendingIds.has(option.modifierOptionId)}
              label={t("optionAvailabilitySwitch", { name: option.name })}
              onChange={(next) =>
                void availability.toggleOption(
                  option.modifierOptionId,
                  option.name,
                  next,
                )
              }
            />
            <span>
              {option.isAvailable
                ? t("itemAvailabilityOn")
                : t("itemAvailabilityOff")}
            </span>
          </span>
        ) : null}
        <label
          className={cn(
            "inline-flex min-h-11 cursor-pointer items-center rounded-full border border-border/70 px-3 py-1 font-medium text-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50",
            busy && "pointer-events-none opacity-50",
          )}
        >
          {isPreparing || uploadMutation.isPending ? (
            <Spinner />
          ) : option.imageUrl ? (
            t("optionImageReplace")
          ) : (
            t("optionImageUpload")
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              handleFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        {option.imageUrl ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="min-h-11"
            disabled={busy}
            onClick={() => setRemoveOpen(true)}
          >
            {removeMutation.isPending ? <Spinner /> : t("optionImageRemove")}
          </Button>
        ) : null}
        <ConfirmDialog
          open={removeOpen}
          onOpenChange={setRemoveOpen}
          tone="destructive"
          title={tc("title")}
          description={tc("description")}
          impact={tc("impact", { option: option.name, group: groupName })}
          confirmLabel={tc("confirm")}
          isPending={removeMutation.isPending}
          onConfirm={async () => {
            try {
              await removeMutation.mutateAsync();
              setRemoveOpen(false);
            } catch {
              return;
            }
          }}
        />
        {isSaved || childGroups.length > 0 ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-h-11"
            disabled={!isSaved || (!canNest && childGroups.length === 0)}
            aria-expanded={showChildren}
            aria-controls={showChildren ? panelId : undefined}
            onClick={() => setShowChildren((open) => !open)}
          >
            {t("modifierSubChoice")}
            {childGroups.length > 0
              ? ` · ${t("modifierSubChoiceCount", { count: childGroups.length })}`
              : ""}
          </Button>
        ) : null}
      </div>
      {!canNest ? (
        <p className="mt-1 text-xs text-muted-foreground">
          {t("modifierMaxDepth")}
        </p>
      ) : null}
      {showChildren ? (
        <div
          id={panelId}
          className="mt-2 ml-3 space-y-3 border-l-2 border-primary/30 pl-2"
        >
          <p className="text-xs text-muted-foreground">
            {t("modifierSubGroupHint", { name: option.name })}{" "}
            {t("modifierChangesAllMenus")}
          </p>
          {childGroups.map((child) => (
            <ModifierGroupBlock
              key={child.modifierGroupId}
              group={child}
              depth={depth + 1}
              branchId={branchId}
              accessToken={accessToken}
              targetLocale={targetLocale}
              onChanged={onChanged}
            />
          ))}
          {canNest ? (
            showNewChild ? (
              <GroupForm
                idPrefix={`new-child-${option.modifierOptionId}`}
                initial={EMPTY_GROUP}
                pending={createChildMutation.isPending}
                submitLabel={t("modifierGroupCreateSubmit")}
                serverError={
                  createChildMutation.error
                    ? apiErrorMessage(
                        createChildMutation.error,
                        t("modifierGroupCreateError"),
                      )
                    : null
                }
                onSubmit={(values) => createChildMutation.mutate(values)}
                onCancel={() => {
                  createChildMutation.reset();
                  setShowNewChild(false);
                }}
              />
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => setShowNewChild(true)}
              >
                <Plus className="size-3.5" />
                {t("modifierCreateGroup")}
              </Button>
            )
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

export function ModifierGroupsEditor({
  branchId,
  accessToken,
  item,
  targetLocale,
}: ModifierGroupsEditorProps) {
  const t = useTranslations("MenuStudio");
  const queryClient = useQueryClient();
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [search, setSearch] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const groupsQuery = useQuery({
    queryKey: ["menus", "modifier-groups", branchId],
    queryFn: () => menusApi.listModifierGroups(accessToken, branchId),
  });

  const invalidateAll = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["menus", "modifier-groups"] }),
      queryClient.invalidateQueries({ queryKey: ["menus", "detail"] }),
    ]);

  const attachedGroupIds = useMemo(
    () => new Set(item.modifierGroups.map((group) => group.modifierGroupId)),
    [item.modifierGroups],
  );
  const [initialAttachedIds] = useState(attachedGroupIds);

  const [optimisticIds, setOptimisticIds] = useState<string[] | null>(null);
  const inflightRef = useRef(0);
  const shownGroupIds = useMemo(
    () => (optimisticIds ? new Set(optimisticIds) : attachedGroupIds),
    [optimisticIds, attachedGroupIds],
  );

  const setGroupsMutation = useMutation({
    mutationFn: (modifierGroupIds: string[]) =>
      menusApi.setMenuItemModifierGroups(accessToken, item.menuItemId, {
        modifierGroupIds,
      }),
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, t("modifierAttachError")),
      );
    },
    onSettled: async () => {
      inflightRef.current -= 1;
      if (inflightRef.current > 0) {
        return;
      }
      await invalidateAll();
      setOptimisticIds(null);
    },
  });

  const toggleGroup = (modifierGroupId: string, nextChecked: boolean) => {
    const current = optimisticIds ?? [...attachedGroupIds];
    const nextIds = nextChecked
      ? [...current.filter((id) => id !== modifierGroupId), modifierGroupId]
      : current.filter((id) => id !== modifierGroupId);
    setOptimisticIds(nextIds);
    inflightRef.current += 1;
    setGroupsMutation.mutate(nextIds);
  };

  const createGroupMutation = useMutation({
    mutationFn: (values: GroupFormValues) =>
      menusApi.createModifierGroup(accessToken, {
        branchId,
        name: values.name,
        selectionType: values.selectionType,
        isRequired: values.isRequired,
        ...(values.selectionType === "ONE" ? { maxSelect: 1 } : {}),
        ...(values.selectionType === "MANY"
          ? {
              minSelect: values.minSelect,
              ...(values.maxSelect !== null
                ? { maxSelect: values.maxSelect }
                : {}),
            }
          : {}),
      }),
    onSuccess: async (group) => {
      setIsCreatingGroup(false);
      await invalidateAll();
      toggleGroup(group.modifierGroupId, true);
      toast.success(t("modifierGroupCreateSuccess", { name: group.name }));
    },
    onError: (error) => {
      if (!(error instanceof ApiError && error.status === 400)) {
        toast.error(apiErrorMessage(error, t("modifierGroupCreateError")));
      }
    },
  });

  const groups = useMemo(() => {
    const all = groupsQuery.data ?? [];
    const ordered = [
      ...all.filter((group) => initialAttachedIds.has(group.modifierGroupId)),
      ...all.filter((group) => !initialAttachedIds.has(group.modifierGroupId)),
    ];
    const needle = search.trim().toLocaleLowerCase();

    return needle
      ? ordered.filter((group) =>
          group.name.toLocaleLowerCase().includes(needle),
        )
      : ordered;
  }, [groupsQuery.data, initialAttachedIds, search]);

  const totalGroups = groupsQuery.data?.length ?? 0;

  const toggleExpanded = (modifierGroupId: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(modifierGroupId)) {
        next.delete(modifierGroupId);
      } else {
        next.add(modifierGroupId);
      }
      return next;
    });
  };

  return (
    <div className="rounded-2xl border border-border/70 bg-background/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          {t("modifierSectionTitle")}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11"
          onClick={() => setIsCreatingGroup((open) => !open)}
        >
          <Plus className="size-3.5" />
          {t("modifierCreateGroup")}
        </Button>
      </div>

      {isCreatingGroup ? (
        <div className="mt-3">
          <GroupForm
            idPrefix="new-modifier-group"
            initial={EMPTY_GROUP}
            pending={createGroupMutation.isPending}
            submitLabel={t("modifierGroupCreateSubmit")}
            serverError={
              createGroupMutation.error
                ? apiErrorMessage(
                    createGroupMutation.error,
                    t("modifierGroupCreateError"),
                  )
                : null
            }
            onSubmit={(values) => createGroupMutation.mutate(values)}
            onCancel={() => {
              createGroupMutation.reset();
              setIsCreatingGroup(false);
            }}
          />
        </div>
      ) : null}

      {totalGroups > SEARCH_THRESHOLD ? (
        <FieldGroup className="mt-3">
          <TextInput
            id="modifier-group-search"
            type="search"
            value={search}
            placeholder={t("modifierSearchPlaceholder")}
            aria-label={t("modifierSearchLabel")}
            onChange={(event) => setSearch(event.target.value)}
          />
        </FieldGroup>
      ) : null}

      <div className="mt-3 space-y-3">
        {groupsQuery.isPending ? (
          <Skeleton className="h-10 w-full rounded-xl" />
        ) : null}

        {groupsQuery.isError ? (
          <InlineAlert
            role="alert"
            tone="danger"
            className="rounded-xl p-3 text-sm"
          >
            <p>{t("modifierGroupsLoadError")}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="mt-2 min-h-11 rounded-full"
              onClick={() => void groupsQuery.refetch()}
            >
              {t("modifierRetry")}
            </Button>
          </InlineAlert>
        ) : null}

        {groupsQuery.isSuccess && totalGroups === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("modifierGroupsEmpty")}
          </p>
        ) : null}

        {groupsQuery.isSuccess && totalGroups > 0 && groups.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("modifierNoMatches")}
          </p>
        ) : null}

        {groups.map((group) => {
          const isAttached = shownGroupIds.has(group.modifierGroupId);
          const isExpanded = expandedIds.has(group.modifierGroupId);
          const bodyId = `modifier-group-body-${group.modifierGroupId}`;
          const listTranslation = translatedName(
            group.translations,
            targetLocale,
          );

          return (
            <div
              key={group.modifierGroupId}
              className="rounded-xl border border-border/70 bg-card p-3"
            >
              <div className="flex items-start gap-2">
                <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-0.5 cursor-pointer"
                    checked={isAttached}
                    onChange={(event) =>
                      toggleGroup(group.modifierGroupId, event.target.checked)
                    }
                  />
                  <span className="min-w-0">
                    <span className="break-words text-sm font-medium">
                      {group.name}
                    </span>{" "}
                    <span className="text-xs text-muted-foreground">
                      ({t(`modifierSelectionType_${group.selectionType}`)}
                      {group.isRequired
                        ? `, ${t("modifierGroupRequiredLabel")}`
                        : ""}
                      ,{" "}
                      {t("modifierOptionsCount", {
                        count: group.options.length,
                      })}
                      )
                    </span>
                    {listTranslation ? (
                      <span className="mt-0.5 block break-words text-xs text-muted-foreground">
                        {t("modifierTranslatedAs", {
                          locale: targetLocale,
                          name: listTranslation,
                        })}
                      </span>
                    ) : null}
                  </span>
                </label>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className="size-11 shrink-0 rounded-full"
                  aria-expanded={isExpanded}
                  aria-controls={bodyId}
                  aria-label={
                    isExpanded
                      ? t("modifierHideOptions", { name: group.name })
                      : t("modifierShowOptions", { name: group.name })
                  }
                  onClick={() => toggleExpanded(group.modifierGroupId)}
                >
                  <ChevronDown
                    className={cn("transition", isExpanded && "rotate-180")}
                  />
                </Button>
              </div>

              {isExpanded ? (
                <div id={bodyId} className="mt-2 ml-6">
                  <ModifierGroupBlock
                    group={group}
                    depth={1}
                    branchId={branchId}
                    accessToken={accessToken}
                    targetLocale={targetLocale}
                    onChanged={invalidateAll}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
