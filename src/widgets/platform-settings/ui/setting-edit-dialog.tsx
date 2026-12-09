"use client";

import { useId, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { platformSettingsApi } from "@/shared/api/platform-settings-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import type { SettingItem, SettingsList } from "@/shared/types/platform-settings";
import { CheckboxRow, FieldHint, TextArea, TextInput } from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import {
  INHERIT_DRAFT,
  REASON_MAX,
  REASON_MIN,
  SETTINGS_HISTORY_KEY,
  SETTINGS_QUERY_KEY,
  buildChange,
  describeSettingError,
  draftFromItem,
  fallbackValue,
  formatSettingValue,
  isReasonValid,
  localizedText,
  mergeUpdatedItems,
  planChange,
  raisesMinVersion,
  ruleMessageKey,
  ruleParams,
  type ValueLabels,
} from "../lib/setting-form";

export type EditMode = "edit" | "reset";

type SettingEditDialogProps = {
  item: SettingItem;
  mode: EditMode;
  locale: string;
  labels: ValueLabels;
  onClose: () => void;
};

export function SettingEditDialog({
  item,
  mode,
  locale,
  labels,
  onClose,
}: SettingEditDialogProps) {
  const t = useTranslations("PlatformSettings");
  const session = useAdminSession();
  const queryClient = useQueryClient();
  const fieldId = useId();
  const initialDraft = mode === "reset" ? INHERIT_DRAFT : draftFromItem(item);
  const [draft, setDraft] = useState(initialDraft);
  const [reason, setReason] = useState("");
  const [confirmedBlock, setConfirmedBlock] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const plan =
    mode === "reset"
      ? item.source === "db"
        ? ({ kind: "reset" } as const)
        : ({ kind: "none" } as const)
      : planChange(item, draft);
  const dirty = draft !== initialDraft;
  const blocksTablets = raisesMinVersion(item, plan);
  const reasonOk = !item.requiresReason || isReasonValid(reason);
  const canSave =
    (plan.kind === "set" || plan.kind === "reset") &&
    reasonOk &&
    (!blocksTablets || confirmedBlock);
  const label = localizedText(item, "label", locale);
  const description = localizedText(item, "description", locale);
  const fallback = formatSettingValue(fallbackValue(item), labels);
  const ruleMessage =
    plan.kind === "invalid" && dirty
      ? t(ruleMessageKey(plan.rule), ruleParams(item))
      : null;

  const saveMutation = useMutation({
    mutationFn: () => {
      if (plan.kind !== "set" && plan.kind !== "reset") {
        throw new Error("nothing to save");
      }

      return platformSettingsApi.update(session.accessToken!, {
        changes: [buildChange(item, plan)],
        ...(item.requiresReason ? { reason: reason.trim() } : {}),
      });
    },
    onSuccess: (result) => {
      queryClient.setQueryData<SettingsList>(SETTINGS_QUERY_KEY, (current) =>
        current
          ? { ...current, items: mergeUpdatedItems(current.items, result.items) }
          : current
      );
      void queryClient.invalidateQueries({ queryKey: SETTINGS_HISTORY_KEY });
      toast.success(t(mode === "reset" ? "resetSuccess" : "saveSuccess"));

      for (const warning of result.warnings) {
        toast.warning(
          t.has(`warnings.${warning.code}`)
            ? t(`warnings.${warning.code}`)
            : t("warnings.generic")
        );
      }

      onClose();
    },
    onError: (error) => {
      const info = describeSettingError(error);

      if (info.kind === "conflict") {
        void queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEY });
        toast.error(t("errors.conflict"));
        onClose();
        return;
      }

      if (info.kind === "tableMissing") {
        void queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEY });
        setServerError(t("tableMissing"));
        return;
      }

      if (info.kind === "rule") {
        setServerError(t(ruleMessageKey(info.rule), ruleParams(item)));
        return;
      }

      if (info.kind === "code") {
        setServerError(t(`errors.${info.code}`));
        return;
      }

      setServerError(apiErrorMessage(error, t("errors.generic")));
    },
  });

  const busy = saveMutation.isPending;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-xl">
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();

            if (canSave && !busy) {
              setServerError(null);
              saveMutation.mutate();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {mode === "reset"
                ? t("resetTitle", { label })
                : t("editTitle", { label })}
            </DialogTitle>
            <DialogDescription>
              {mode === "reset"
                ? t(item.envValue !== null ? "resetFromEnv" : "resetFromDefault", {
                    value: fallback,
                  })
                : description}
            </DialogDescription>
          </DialogHeader>

          {mode === "edit" ? (
            <SettingField
              item={item}
              fieldId={fieldId}
              draft={draft}
              onChange={setDraft}
              disabled={busy}
              error={ruleMessage}
              fallback={fallback}
              labels={labels}
            />
          ) : null}

          {blocksTablets ? (
            <InlineAlert tone="warning" className="grid gap-3">
              <p>{t("minVersionWarning")}</p>
              <CheckboxRow className="min-w-0 items-start bg-background/80 text-foreground">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0"
                  checked={confirmedBlock}
                  disabled={busy}
                  onChange={(event) => setConfirmedBlock(event.target.checked)}
                />
                <span className="min-w-0 break-words">
                  {t("minVersionConfirm")}
                </span>
              </CheckboxRow>
            </InlineAlert>
          ) : null}

          {item.requiresReason ? (
            <div className="grid gap-1.5">
              <div className="flex items-center gap-1.5">
                <label htmlFor={`${fieldId}-reason`} className="text-sm font-medium">
                  {t("reasonLabel")}
                </label>
                <LazyInfoTip label={t("reasonTipLabel")} side="bottom">
                  <p>{t("reasonTipText", { min: REASON_MIN, max: REASON_MAX })}</p>
                </LazyInfoTip>
              </div>
              <TextArea
                id={`${fieldId}-reason`}
                rows={3}
                maxLength={REASON_MAX}
                value={reason}
                disabled={busy}
                aria-describedby={`${fieldId}-reason-hint`}
                placeholder={t("reasonPlaceholder", { min: REASON_MIN })}
                onChange={(event) => setReason(event.target.value)}
              />
              <FieldHint id={`${fieldId}-reason-hint`}>
                {t("reasonHint", {
                  count: reason.trim().length,
                  min: REASON_MIN,
                  max: REASON_MAX,
                })}
              </FieldHint>
            </div>
          ) : null}

          {serverError ? <InlineAlert>{serverError}</InlineAlert> : null}

          <DialogFooter className="sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={busy}
              onClick={onClose}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" size="lg" disabled={!canSave || busy}>
              {busy ? <Spinner /> : null}
              {mode === "reset" ? t("resetConfirm") : t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type SettingFieldProps = {
  item: SettingItem;
  fieldId: string;
  draft: string;
  onChange: (value: string) => void;
  disabled: boolean;
  error: string | null;
  fallback: string;
  labels: ValueLabels;
};

function SettingField({
  item,
  fieldId,
  draft,
  onChange,
  disabled,
  error,
  fallback,
  labels,
}: SettingFieldProps) {
  const t = useTranslations("PlatformSettings");
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy = error ? `${hintId} ${errorId}` : hintId;
  const { min, max, maxItems, maxLength } = item.constraints;
  const errorLine = error ? (
    <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
      {error}
    </p>
  ) : null;

  if (item.type === "boolean") {
    const options = [
      { value: "true", label: labels.on },
      { value: "false", label: labels.off },
      { value: INHERIT_DRAFT, label: t("optionInherit", { value: fallback }) },
    ];

    return (
      <fieldset className="grid gap-2" disabled={disabled}>
        <legend className="mb-1 text-sm font-medium">{t("valueLabel")}</legend>
        {options.map((option) => (
          <CheckboxRow key={option.value}>
            <input
              type="radio"
              name={`${fieldId}-value`}
              value={option.value}
              className="size-5 shrink-0"
              checked={draft === option.value}
              onChange={() => onChange(option.value)}
            />
            <span className="min-w-0 break-words">{option.label}</span>
          </CheckboxRow>
        ))}
      </fieldset>
    );
  }

  if (item.type === "emailList") {
    return (
      <div className="grid gap-1.5">
        <label htmlFor={`${fieldId}-input`} className="text-sm font-medium">
          {t("valueLabel")}
        </label>
        <TextArea
          id={`${fieldId}-input`}
          rows={4}
          value={draft}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
        />
        <FieldHint id={hintId}>
          {t("hintEmailList", { maxItems: maxItems ?? 0 })}
        </FieldHint>
        {errorLine}
      </div>
    );
  }

  const inputType =
    item.type === "integer"
      ? "number"
      : item.type === "url"
        ? "url"
        : item.type === "email"
          ? "email"
          : "text";
  const hint =
    item.type === "integer"
      ? t("hintInteger", { min: min ?? 0, max: max ?? 0 })
      : item.type === "url"
        ? t(item.constraints.httpsOnly ? "hintUrlHttps" : "hintUrl")
        : maxLength !== undefined
          ? t("hintMaxLength", { maxLength })
          : t("hintText");

  return (
    <div className="grid gap-1.5">
      <label htmlFor={`${fieldId}-input`} className="text-sm font-medium">
        {t("valueLabel")}
      </label>
      <TextInput
        id={`${fieldId}-input`}
        type={inputType}
        inputMode={item.type === "integer" ? "numeric" : undefined}
        min={item.type === "integer" ? min : undefined}
        max={item.type === "integer" ? max : undefined}
        step={item.type === "integer" ? 1 : undefined}
        value={draft}
        disabled={disabled}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
      />
      <FieldHint id={hintId}>{hint}</FieldHint>
      {errorLine}
    </div>
  );
}
