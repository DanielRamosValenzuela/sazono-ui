"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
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
import {
  getPinLoginCandidate,
  savePinLoginCandidate,
} from "@/features/pin-login/model/pin-login-preferences";
import { authApi } from "@/shared/api/auth-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  PasswordInput,
} from "@/shared/ui/form-controls";

const PIN_LENGTH = 4;
const MAX_PASSWORD_LENGTH = 72;

type ChangePinDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accessToken: string;
  profileId: string;
};

const digitsOnly = (value: string) =>
  value.replace(/\D/g, "").slice(0, PIN_LENGTH);

export function ChangePinDialog({
  open,
  onOpenChange,
  accessToken,
  profileId,
}: ChangePinDialogProps) {
  const t = useTranslations("ChangePin");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const reset = () => {
    setCurrentPassword("");
    setNewPin("");
    setConfirmPin("");
  };

  const mutation = useMutation({
    mutationFn: () => authApi.setPin(newPin, accessToken, currentPassword),
    onSuccess: () => {
      void getPinLoginCandidate().then((stored) =>
        stored?.staffUserId === profileId && !stored.hasPin
          ? savePinLoginCandidate({ ...stored, hasPin: true })
          : undefined,
      );
      toast.success(t("success"));
      reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("error"), { credentials: true }));
    },
  });

  const mismatch = confirmPin.length > 0 && confirmPin !== newPin;
  const canSubmit =
    currentPassword.length > 0 &&
    newPin.length === PIN_LENGTH &&
    confirmPin === newPin;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (mutation.isPending && !next) {
          return;
        }
        if (!next) {
          reset();
        }
        onOpenChange(next);
      }}
    >
      <DialogContent showCloseButton={false} className="max-w-md">
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (canSubmit && !mutation.isPending) {
              mutation.mutate();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <FieldLabel htmlFor="change-pin-current">{t("current")}</FieldLabel>
            <PasswordInput
              id="change-pin-current"
              autoComplete="current-password"
              maxLength={MAX_PASSWORD_LENGTH}
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </FieldGroup>

          <FieldGroup>
            <FieldLabel htmlFor="change-pin-new">{t("new")}</FieldLabel>
            <PasswordInput
              id="change-pin-new"
              autoComplete="off"
              inputMode="numeric"
              maxLength={PIN_LENGTH}
              value={newPin}
              onChange={(event) => setNewPin(digitsOnly(event.target.value))}
            />
            <FieldHint>{t("hint")}</FieldHint>
          </FieldGroup>

          <FieldGroup>
            <FieldLabel htmlFor="change-pin-confirm">{t("confirm")}</FieldLabel>
            <PasswordInput
              id="change-pin-confirm"
              autoComplete="off"
              inputMode="numeric"
              maxLength={PIN_LENGTH}
              value={confirmPin}
              onChange={(event) => setConfirmPin(digitsOnly(event.target.value))}
            />
            {mismatch ? (
              <FieldHint className="text-destructive">
                {t("mismatch")}
              </FieldHint>
            ) : null}
          </FieldGroup>

          <DialogFooter className="flex-col-reverse gap-3 sm:flex-row-reverse sm:justify-start">
            <Button
              type="submit"
              size="lg"
              className="w-full rounded-full sm:w-auto"
              disabled={!canSubmit || mutation.isPending}
            >
              {mutation.isPending ? <Spinner /> : null}
              {t("submit")}
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              className="w-full rounded-full sm:w-auto"
              disabled={mutation.isPending}
              onClick={() => {
                reset();
                onOpenChange(false);
              }}
            >
              {t("cancel")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
