"use client";

import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import {
  getLastRestaurantSlug,
  restaurantLoginHref,
} from "@/features/admin-session/model/last-restaurant";
import { ApiError } from "@/shared/api/http-client";
import { passwordRecoveryApi } from "@/shared/api/password-recovery-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useClientReady } from "@/shared/lib/use-client-ready";
import { FieldError } from "@/shared/ui/field-error";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  PasswordInput,
} from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { RecoveryFrame, recoveryLinkClass } from "./recovery-frame";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

type ResetFormValues = {
  newPassword: string;
  confirmPassword: string;
};

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);

  return () => window.removeEventListener("hashchange", onChange);
}

function readHash() {
  return window.location.hash;
}

function readServerHash() {
  return "";
}

function parseToken(hash: string) {
  const value = new URLSearchParams(hash.slice(1)).get("token");

  return value && TOKEN_PATTERN.test(value) ? value : null;
}

export function ResetPasswordForm() {
  const t = useTranslations("PasswordRecovery");
  const isClientReady = useClientReady();
  const hash = useSyncExternalStore(subscribeToHash, readHash, readServerHash);
  const token = parseToken(hash);
  const doneTitleRef = useRef<HTMLParagraphElement>(null);
  const form = useForm<ResetFormValues>({
    defaultValues: { newPassword: "", confirmPassword: "" },
  });
  const newPasswordError = form.formState.errors.newPassword?.message;
  const confirmError = form.formState.errors.confirmPassword?.message;

  const mutation = useMutation({
    mutationFn: (newPassword: string) =>
      passwordRecoveryApi.resetPassword({ token: token ?? "", newPassword }),
    onSuccess: () => {
      window.history.replaceState(null, "", window.location.pathname);
    },
  });

  useEffect(() => {
    if (mutation.isSuccess) {
      doneTitleRef.current?.focus();
    }
  }, [mutation.isSuccess]);

  const loginHref = restaurantLoginHref(
    isClientReady ? getLastRestaurantSlug() : null,
  );
  const tokenInvalid =
    mutation.error instanceof ApiError &&
    mutation.error.code === "PASSWORD_RESET_TOKEN_INVALID";
  const clearServerError = () => {
    if (!tokenInvalid) {
      mutation.reset();
    }
  };
  const serverError = mutation.error
    ? apiErrorMessage(mutation.error, t("resetError"))
    : null;

  const platformLink = (
    <Link href="/admin" className={recoveryLinkClass}>
      {t("platformLogin")}
    </Link>
  );

  const newLinkButton = (
    <Link
      href="/recuperar"
      className={cn(
        buttonVariants({ variant: "outline", size: "lg" }),
        "w-full",
      )}
    >
      {t("requestNewLink")}
    </Link>
  );

  if (!isClientReady) {
    return (
      <RecoveryFrame title={t("resetTitle")}>
        <div className="flex justify-center py-6" aria-busy="true">
          <Spinner />
        </div>
      </RecoveryFrame>
    );
  }

  if (mutation.isSuccess) {
    return (
      <RecoveryFrame title={t("resetTitle")} footer={platformLink}>
        <div className="space-y-4">
          <InlineAlert tone="success">
            <p
              ref={doneTitleRef}
              tabIndex={-1}
              className="font-semibold outline-none"
            >
              {t("resetDoneTitle")}
            </p>
            <p className="mt-1">{t("resetDoneDescription")}</p>
          </InlineAlert>
          <Link
            href={loginHref}
            className={cn(buttonVariants({ size: "lg" }), "w-full")}
          >
            {t("goToLogin")}
          </Link>
        </div>
      </RecoveryFrame>
    );
  }

  if (!token) {
    return (
      <RecoveryFrame title={t("resetTitle")} footer={platformLink}>
        <div className="space-y-4">
          <InlineAlert tone="warning">{t("missingToken")}</InlineAlert>
          {newLinkButton}
        </div>
      </RecoveryFrame>
    );
  }

  return (
    <RecoveryFrame
      title={t("resetTitle")}
      subtitle={t("resetSubtitle")}
      footer={platformLink}
    >
      <form
        noValidate
        onSubmit={form.handleSubmit((values) =>
          mutation.mutate(values.newPassword),
        )}
        className="space-y-4"
      >
        <FieldGroup>
          <FieldLabel htmlFor="reset-new-password">
            {t("newPassword")}
          </FieldLabel>
          <PasswordInput
            id="reset-new-password"
            autoComplete="new-password"
            maxLength={MAX_PASSWORD_LENGTH}
            aria-invalid={newPasswordError ? true : undefined}
            aria-describedby={
              newPasswordError
                ? "reset-new-password-error"
                : "reset-new-password-hint"
            }
            {...form.register("newPassword", {
              validate: (value) =>
                value.length >= MIN_PASSWORD_LENGTH ||
                t("passwordTooShort", { count: MIN_PASSWORD_LENGTH }),
              onChange: () => {
                form.clearErrors();
                clearServerError();
              },
            })}
          />
          {newPasswordError ? (
            <FieldError
              id="reset-new-password-error"
              message={newPasswordError}
            />
          ) : (
            <FieldHint id="reset-new-password-hint">
              {t("minHint", { count: MIN_PASSWORD_LENGTH })}
            </FieldHint>
          )}
        </FieldGroup>

        <FieldGroup>
          <FieldLabel htmlFor="reset-confirm-password">
            {t("confirmPassword")}
          </FieldLabel>
          <PasswordInput
            id="reset-confirm-password"
            autoComplete="new-password"
            maxLength={MAX_PASSWORD_LENGTH}
            aria-invalid={confirmError ? true : undefined}
            aria-describedby={
              confirmError ? "reset-confirm-password-error" : undefined
            }
            {...form.register("confirmPassword", {
              validate: (value, values) =>
                value === values.newPassword || t("mismatch"),
              onChange: () => {
                form.clearErrors("confirmPassword");
                clearServerError();
              },
            })}
          />
          <FieldError
            id="reset-confirm-password-error"
            message={confirmError}
          />
        </FieldGroup>

        {serverError ? (
          <InlineAlert tone="danger">
            <p>{serverError}</p>
            {tokenInvalid ? (
              <p className="mt-1">{t("invalidHint")}</p>
            ) : null}
          </InlineAlert>
        ) : null}

        {tokenInvalid ? (
          newLinkButton
        ) : (
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <>
                <Spinner />
                {t("resetSubmitting")}
              </>
            ) : (
              t("resetSubmit")
            )}
          </Button>
        )}
      </form>
    </RecoveryFrame>
  );
}
