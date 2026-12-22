"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/shared/api/admin-api";
import { formatAppDateTime } from "@/shared/lib/format";
import { parseFeePercent } from "@/shared/lib/fee-percent";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  TextInput,
} from "@/shared/ui/form-controls";

type PlatformFeeFieldProps = {
  accessToken: string;
  restaurantId: string;
  feeBps: number;
  nextMonth: string;
  scheduledBps: number | null;
  readOnly: boolean;
  onSaved: () => void;
};

export function PlatformFeeField({
  accessToken,
  restaurantId,
  feeBps,
  nextMonth,
  scheduledBps,
  readOnly,
  onSaved,
}: PlatformFeeFieldProps) {
  const t = useTranslations("RestaurantDetail");
  const locale = useLocale();
  const nextBps = scheduledBps ?? feeBps;
  const [draft, setDraft] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const draftBps = draft === null ? null : parseFeePercent(draft);
  const changed = draftBps !== null && draftBps !== nextBps;
  const monthName = (period: string) =>
    formatAppDateTime(`${period}-01T12:00:00Z`, locale, {
      month: "long",
      year: "numeric",
    });
  const month = monthName(nextMonth);
  const invalid = draft !== null && draftBps === null;
  const rate = (bps: number) => `${bps / 100}%`;
  const mutation = useMutation({
    mutationFn: (input: { feeBps: number; reason: string }) =>
      adminApi.setRestaurantPlatformFee(accessToken, restaurantId, {
        ...input,
        effectiveMonth: nextMonth,
      }),
    onSuccess: (saved) => {
      setDraft(null);
      setConfirming(false);
      toast.success(
        t("platformFeeSaved", { month: monthName(saved.platformFeeNextMonth) })
      );
      onSaved();
    },
    onError: (error) => {
      setConfirming(false);
      toast.error(apiErrorMessage(error, t("platformFeeError")));
      onSaved();
    },
  });

  return (
    <FieldGroup>
      <FieldLabel htmlFor="detail-platform-fee">{t("platformFee")}</FieldLabel>
      <div className="flex items-center gap-2">
        <TextInput
          id="detail-platform-fee"
          inputMode="decimal"
          autoComplete="off"
          maxLength={6}
          readOnly={readOnly}
          aria-invalid={invalid}
          value={draft ?? String(feeBps / 100)}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              setConfirming(changed);
            }
          }}
        />
        <span aria-hidden="true" className="text-sm text-muted-foreground">
          %
        </span>
        {changed ? (
          <Button type="button" variant="outline" onClick={() => setConfirming(true)}>
            {t("platformFeeChange")}
          </Button>
        ) : null}
      </div>
      {invalid ? (
        <p role="alert" className="text-xs text-destructive">
          {t("platformFeeInvalid")}
        </p>
      ) : (
        <FieldHint>
          {scheduledBps === null
            ? t("platformFeeHint")
            : t("platformFeeScheduled", { month, rate: rate(scheduledBps) })}
        </FieldHint>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        tone="warning"
        requireReason
        title={t("platformFeeConfirmTitle")}
        confirmLabel={t("platformFeeChange")}
        isPending={mutation.isPending}
        impact={
          draftBps === null
            ? null
            : t("platformFeeImpact", {
                from: rate(nextBps),
                to: rate(draftBps),
                month,
              })
        }
        onConfirm={async (reason) => {
          if (draftBps === null || !reason) {
            return;
          }
          await mutation
            .mutateAsync({ feeBps: draftBps, reason })
            .catch(() => undefined);
        }}
      />
    </FieldGroup>
  );
}
