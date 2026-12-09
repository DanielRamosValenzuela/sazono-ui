"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Copy, KeyRound } from "lucide-react";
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
import { adminApi } from "@/shared/api/admin-api";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import type { StaffUser } from "@/shared/types/admin";
import { apiErrorMessage } from "@/shared/lib/api-error-message";

type StaffCredentialsActionsProps = {
  staffUser: StaffUser;
  accessToken: string;
};

export function StaffCredentialsActions({
  staffUser,
  accessToken,
}: StaffCredentialsActionsProps) {
  const t = useTranslations("AdminStaff.credentials");
  const [passwordConfirmOpen, setPasswordConfirmOpen] = useState(false);
  const [pinConfirmOpen, setPinConfirmOpen] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(
    null
  );
  const name = `${staffUser.firstName} ${staffUser.lastName}`;

  const passwordMutation = useMutation({
    mutationFn: () =>
      adminApi.resetStaffPassword(accessToken, staffUser.staffUserId),
    onSuccess: (result) => {
      setPasswordConfirmOpen(false);
      const generated =
        result?.temporaryPassword ?? result?.password ?? result?.newPassword;
      if (generated) {
        setTemporaryPassword(generated);
        return;
      }
      toast.success(t("passwordResetDone"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("passwordError")));
    },
  });

  const pinMutation = useMutation({
    mutationFn: () =>
      adminApi.resetStaffPin(accessToken, staffUser.staffUserId),
    onSuccess: () => {
      setPinConfirmOpen(false);
      toast.success(t("pinResetDone", { name }));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("pinError")));
    },
  });

  const copyPassword = async () => {
    if (!temporaryPassword) {
      return;
    }
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyError"));
    }
  };

  return (
    <div>
      <div className="flex items-center gap-1">
        <p className="text-sm font-medium">{t("title")}</p>
        <LazyInfoTip
          label={t("pinTipLabel")}
          className="-my-0.5 pointer-coarse:-my-3"
        >
          {t("pinTip")}
        </LazyInfoTip>
      </div>
      <p className="mt-0.5 text-xs leading-6 text-muted-foreground">
        {t("hint")}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11 rounded-full"
          onClick={() => setPasswordConfirmOpen(true)}
        >
          <KeyRound className="size-4" />
          {t("resetPassword")}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 rounded-full"
          onClick={() => setPinConfirmOpen(true)}
        >
          {t("resetPin")}
        </Button>
      </div>

      <ConfirmDialog
        open={passwordConfirmOpen}
        onOpenChange={setPasswordConfirmOpen}
        tone="warning"
        title={t("passwordConfirmTitle")}
        description={t("passwordConfirmDescription", { name })}
        impact={t("passwordConfirmImpact")}
        confirmLabel={t("resetPassword")}
        isPending={passwordMutation.isPending}
        onConfirm={() => passwordMutation.mutateAsync().catch(() => undefined)}
      />

      <ConfirmDialog
        open={pinConfirmOpen}
        onOpenChange={setPinConfirmOpen}
        tone="warning"
        title={t("pinConfirmTitle")}
        description={t("pinConfirmDescription", { name })}
        confirmLabel={t("resetPin")}
        isPending={pinMutation.isPending}
        onConfirm={() => pinMutation.mutateAsync().catch(() => undefined)}
      />

      <Dialog
        open={temporaryPassword !== null}
        onOpenChange={(open) => {
          if (!open) {
            setTemporaryPassword(null);
          }
        }}
      >
        <DialogContent showCloseButton={false} className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("resultTitle")}</DialogTitle>
            <DialogDescription>
              {t("resultDescription", { name })}
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/60 p-3">
            <code className="min-w-0 flex-1 font-mono text-base break-all select-all">
              {temporaryPassword}
            </code>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11 shrink-0"
              aria-label={t("copy")}
              onClick={() => void copyPassword()}
            >
              <Copy className="size-4" />
            </Button>
          </div>
          <p className="text-xs leading-6 text-muted-foreground">
            {t("resultWarning")}
          </p>
          <DialogFooter>
            <Button
              type="button"
              size="lg"
              className="w-full rounded-full sm:w-auto"
              onClick={() => setTemporaryPassword(null)}
            >
              {t("done")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
