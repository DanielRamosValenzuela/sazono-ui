"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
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
import { FieldGroup, FieldLabel, TextInput } from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { RecoveryFrame, recoveryLinkClass } from "./recovery-frame";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAIL_UNAVAILABLE_STATUSES = [404, 503];

type ForgotFormValues = {
  email: string;
};

function isMailUnavailable(error: unknown) {
  return (
    error instanceof ApiError &&
    (error.code === "MAIL_NOT_CONFIGURED" ||
      MAIL_UNAVAILABLE_STATUSES.includes(error.status))
  );
}

export function ForgotPasswordForm() {
  const t = useTranslations("PasswordRecovery");
  const locale = useLocale();
  const isClientReady = useClientReady();
  const [sent, setSent] = useState(false);
  const form = useForm<ForgotFormValues>({ defaultValues: { email: "" } });
  const emailError = form.formState.errors.email?.message;

  const mutation = useMutation({
    mutationFn: (email: string) =>
      passwordRecoveryApi.requestReset({ email, locale }),
    onSuccess: () => setSent(true),
  });

  const serverError = mutation.error
    ? isMailUnavailable(mutation.error)
      ? t("unavailable")
      : apiErrorMessage(mutation.error)
    : null;

  const loginHref = restaurantLoginHref(
    isClientReady ? getLastRestaurantSlug() : null,
  );

  const reset = () => {
    mutation.reset();
    form.reset();
    setSent(false);
  };

  return (
    <RecoveryFrame
      title={t("forgotTitle")}
      subtitle={sent ? undefined : t("forgotSubtitle")}
      withLocaleSwitcher
      footer={
        <>
          <Link href={loginHref} className={recoveryLinkClass}>
            {t("backToLogin")}
          </Link>
          <Link href="/admin" className={recoveryLinkClass}>
            {t("platformLogin")}
          </Link>
        </>
      }
    >
      {sent ? (
        <div className="space-y-4">
          <InlineAlert tone="success" aria-live="polite">
            <p className="font-semibold">{t("sentTitle")}</p>
            <p className="mt-1">{t("sentDescription")}</p>
          </InlineAlert>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            onClick={reset}
          >
            {t("useAnotherEmail")}
          </Button>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={form.handleSubmit((values) =>
            mutation.mutate(values.email.trim().toLowerCase()),
          )}
          className="space-y-4"
        >
          <FieldGroup>
            <FieldLabel htmlFor="forgot-email">{t("email")}</FieldLabel>
            <TextInput
              id="forgot-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              maxLength={254}
              placeholder={t("emailPlaceholder")}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "forgot-email-error" : undefined}
              {...form.register("email", {
                validate: (value) => {
                  const email = value.trim();

                  if (!email) {
                    return t("emailRequired");
                  }

                  return EMAIL_PATTERN.test(email) || t("emailInvalid");
                },
                onChange: () => {
                  form.clearErrors("email");
                  mutation.reset();
                },
              })}
            />
            <FieldError id="forgot-email-error" message={emailError} />
          </FieldGroup>

          {serverError ? (
            <InlineAlert tone="danger">{serverError}</InlineAlert>
          ) : null}

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <>
                <Spinner />
                {t("submitting")}
              </>
            ) : (
              t("submit")
            )}
          </Button>
        </form>
      )}
    </RecoveryFrame>
  );
}
