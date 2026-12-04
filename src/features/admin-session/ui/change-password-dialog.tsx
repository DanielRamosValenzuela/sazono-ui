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
import { authApi } from "@/shared/api/auth-api";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  PasswordInput,
} from "@/shared/ui/form-controls";
import { apiErrorMessage } from "@/shared/lib/api-error-message";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

type ChangePasswordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accessToken: string;
};

export function ChangePasswordDialog({
  open,
  onOpenChange,
  accessToken,
}: ChangePasswordDialogProps) {
  const t = useTranslations("ChangePassword");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const reset = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const mutation = useMutation({
    mutationFn: () =>
      authApi.changePassword(accessToken, { currentPassword, newPassword }),
    onSuccess: (response) => {
      useAdminSessionStore.getState().setSession(response);
      toast.success(t("success"));
      reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("error"), { credentials: true }));
    },
  });

  const tooShort =
    newPassword.length > 0 && newPassword.length < MIN_PASSWORD_LENGTH;
  const mismatch =
    confirmPassword.length > 0 && confirmPassword !== newPassword;
  const canSubmit =
    currentPassword.length > 0 &&
    newPassword.length >= MIN_PASSWORD_LENGTH &&
    confirmPassword === newPassword &&
    newPassword !== currentPassword;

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
            if (canSubmit) {
              mutation.mutate();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <FieldLabel htmlFor="change-password-current">
              {t("current")}
            </FieldLabel>
            <PasswordInput
              id="change-password-current"
              autoComplete="current-password"
              maxLength={MAX_PASSWORD_LENGTH}
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </FieldGroup>

          <FieldGroup>
            <FieldLabel htmlFor="change-password-new">{t("new")}</FieldLabel>
            <PasswordInput
              id="change-password-new"
              autoComplete="new-password"
              maxLength={MAX_PASSWORD_LENGTH}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
            <FieldHint className={tooShort ? "text-destructive" : undefined}>
              {t("minHint", { count: MIN_PASSWORD_LENGTH })}
            </FieldHint>
          </FieldGroup>

          <FieldGroup>
            <FieldLabel htmlFor="change-password-confirm">
              {t("confirm")}
            </FieldLabel>
            <PasswordInput
              id="change-password-confirm"
              autoComplete="new-password"
              maxLength={MAX_PASSWORD_LENGTH}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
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
