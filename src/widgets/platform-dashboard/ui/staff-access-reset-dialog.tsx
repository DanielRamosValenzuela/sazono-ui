"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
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
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import { adminApi } from "@/shared/api/admin-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { resolvePlatformRole } from "@/shared/lib/platform-role";
import type { RestaurantStaffMember } from "@/shared/types/analytics";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  TextArea,
  TextInput,
} from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import {
  ACCESS_RESET_EMAIL_MAX,
  ACCESS_RESET_REASON_MAX,
  ACCESS_RESET_REASON_MIN,
  accessResetErrorKey,
  accessResetFormState,
} from "../lib/staff-access-reset";

type StaffAccessResetDialogProps = {
  restaurantId: string;
  member: Pick<
    RestaurantStaffMember,
    "staffUserId" | "email" | "firstName" | "lastName"
  >;
  onClose: () => void;
};

type TemporaryAccess = {
  email: string;
  temporaryPassword: string;
};

type AccessResultViewProps = {
  name: string;
  access: TemporaryAccess;
  copied: boolean;
  copyRef: RefObject<HTMLButtonElement | null>;
  onCopy: () => void;
  onDone: () => void;
};

export function AccessResultView({
  name,
  access,
  copied,
  copyRef,
  onCopy,
  onDone,
}: AccessResultViewProps) {
  const t = useTranslations("RestaurantDetail.accessReset");

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("resultTitle", { name })}</DialogTitle>
        <DialogDescription>
          {t("resultDescription", { email: access.email })}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-2">
        <p className="text-sm font-medium">{t("passwordLabel")}</p>
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/60 p-3">
          <code
            translate="no"
            className="min-w-0 flex-1 font-mono text-lg tracking-wide break-all select-all"
          >
            {access.temporaryPassword}
          </code>
          <Button
            ref={copyRef}
            type="button"
            variant="outline"
            className="shrink-0 rounded-full"
            aria-describedby="staff-access-reset-once"
            onClick={onCopy}
          >
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied ? t("copied") : t("copy")}
          </Button>
        </div>
        <p
          id="staff-access-reset-once"
          className="text-xs leading-6 font-medium text-destructive"
        >
          {t("resultOnce")}
        </p>
      </div>
      <ul className="list-disc space-y-1 pl-5 text-sm leading-6">
        <li>{t("resultSessions")}</li>
        <li>{t("resultChannel")}</li>
        <li>{t("resultChange")}</li>
      </ul>
      <DialogFooter className="flex-col-reverse gap-3 sm:flex-row-reverse sm:justify-start">
        <Button
          type="button"
          size="lg"
          className="w-full rounded-full sm:w-auto"
          onClick={onDone}
        >
          {t("done")}
        </Button>
      </DialogFooter>
    </>
  );
}

export function StaffAccessResetDialog({
  restaurantId,
  member,
  onClose,
}: StaffAccessResetDialogProps) {
  const t = useTranslations("RestaurantDetail.accessReset");
  const queryClient = useQueryClient();
  const accessToken = useAdminSessionStore((state) => state.accessToken);
  const isPlatformOwner = useAdminSessionStore(
    (state) => resolvePlatformRole(state.user) === "OWNER"
  );
  const copyRef = useRef<HTMLButtonElement>(null);
  const [reason, setReason] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [access, setAccess] = useState<TemporaryAccess | null>(null);
  const [copied, setCopied] = useState(false);
  const name = `${member.firstName} ${member.lastName}`;
  const form = accessResetFormState({ reason, confirmEmail }, member.email);
  const locked = pending || (access !== null && !copied);

  useEffect(() => {
    if (access) {
      copyRef.current?.focus();
    }
  }, [access]);

  if (!isPlatformOwner || !member.email) {
    return null;
  }

  const close = () => {
    setAccess(null);
    setReason("");
    setConfirmEmail("");
    onClose();
  };

  const errorText = (caught: unknown) => {
    const key = accessResetErrorKey(caught);

    return key ? t(`errors.${key}`) : apiErrorMessage(caught, t("errors.generic"));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.canSubmit || pending || !accessToken) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      const response = await adminApi.resetStaffAccessAsPlatform(
        accessToken,
        restaurantId,
        member.staffUserId,
        { reason: form.reason, confirmEmail: form.confirmEmail }
      );

      setAccess({
        email: response.email,
        temporaryPassword: response.temporaryPassword,
      });
      setReason("");
      setConfirmEmail("");
      void queryClient.invalidateQueries({ queryKey: ["admin", "restaurants"] });
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setPending(false);
    }
  };

  const copy = async () => {
    if (!access) {
      return;
    }

    try {
      await navigator.clipboard.writeText(access.temporaryPassword);
      setCopied(true);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyError"));
    }
  };

  let emailHint = t("emailHint");

  if (form.emailTyped) {
    emailHint = form.emailMatches ? t("emailMatches") : t("emailDiffers");
  }

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !locked) {
          close();
        }
      }}
    >
      <DialogContent showCloseButton={false} className="max-w-lg">
        {access ? (
          <AccessResultView
            name={name}
            access={access}
            copied={copied}
            copyRef={copyRef}
            onCopy={() => void copy()}
            onDone={close}
          />
        ) : (
          <form
            className="grid gap-4"
            autoComplete="off"
            noValidate
            onSubmit={(event) => void submit(event)}
          >
            <DialogHeader>
              <DialogTitle>{t("title", { name })}</DialogTitle>
              <DialogDescription>{t("description")}</DialogDescription>
            </DialogHeader>
            <InlineAlert tone="warning" className="grid gap-1">
              <p className="font-medium">{t("warningTitle")}</p>
              <p>{t("warningBody")}</p>
            </InlineAlert>
            <div className="rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm">
              <p className="font-medium">{name}</p>
              <p className="break-all text-muted-foreground">{member.email}</p>
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-6">
              <li>{t("impactPassword")}</li>
              <li>{t("impactSessions")}</li>
              <li>{t("impactAudit")}</li>
              <li>{t("impactNotice")}</li>
            </ul>
            <FieldGroup>
              <FieldLabel htmlFor="staff-access-reset-reason">
                {t("reasonLabel")}
              </FieldLabel>
              <TextArea
                id="staff-access-reset-reason"
                rows={3}
                maxLength={ACCESS_RESET_REASON_MAX}
                value={reason}
                disabled={pending}
                placeholder={t("reasonHint")}
                aria-describedby="staff-access-reset-reason-count"
                onChange={(event) => setReason(event.target.value)}
              />
              <FieldHint
                id="staff-access-reset-reason-count"
                className={
                  form.reasonLength > 0 && !form.reasonValid
                    ? "text-destructive"
                    : undefined
                }
              >
                {t("reasonCounter", {
                  count: form.reasonLength,
                  min: ACCESS_RESET_REASON_MIN,
                  max: ACCESS_RESET_REASON_MAX,
                })}
              </FieldHint>
            </FieldGroup>
            <FieldGroup>
              <FieldLabel htmlFor="staff-access-reset-email">
                {t("emailLabel")}
              </FieldLabel>
              <TextInput
                id="staff-access-reset-email"
                type="email"
                inputMode="email"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={ACCESS_RESET_EMAIL_MAX}
                value={confirmEmail}
                disabled={pending}
                aria-describedby="staff-access-reset-email-hint"
                onChange={(event) => setConfirmEmail(event.target.value)}
              />
              <FieldHint
                id="staff-access-reset-email-hint"
                aria-live="polite"
                className={
                  form.emailTyped && !form.emailMatches
                    ? "text-destructive"
                    : undefined
                }
              >
                {emailHint}
              </FieldHint>
            </FieldGroup>
            {error ? <InlineAlert>{error}</InlineAlert> : null}
            <DialogFooter className="flex-col-reverse gap-3 sm:flex-row-reverse sm:justify-start">
              <Button
                type="submit"
                size="lg"
                variant="destructive"
                className="w-full rounded-full sm:w-auto"
                disabled={!form.canSubmit || pending || !accessToken}
              >
                {pending ? <Spinner /> : null}
                {t("submit")}
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="w-full rounded-full sm:w-auto"
                disabled={pending}
                onClick={close}
              >
                {t("cancel")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
