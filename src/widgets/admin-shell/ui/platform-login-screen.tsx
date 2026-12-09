"use client";

import { useEffect } from "react";
import { ChefHat } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { helpHref } from "@/features/help/model/help-url";
import {
  getLastRestaurantSlug,
  restaurantLoginHref,
} from "@/features/admin-session/model/last-restaurant";
import { Spinner } from "@/components/ui/spinner";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import {
  FieldGroup,
  FieldLabel,
  PasswordInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { FieldError } from "@/shared/ui/field-error";
import {
  MIN_LOGIN_PASSWORD_LENGTH,
  useFieldRules,
} from "@/shared/lib/use-field-rules";
import type { LoginRequest } from "@/shared/types/auth";

type PlatformLoginScreenProps = {
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (values: LoginRequest) => void;
};

type PlatformLoginFormValues = {
  email: string;
  password: string;
};

export function PlatformLoginScreen({
  isPending,
  errorMessage,
  onSubmit,
}: PlatformLoginScreenProps) {
  const t = useTranslations("PlatformLoginScreen");
  const rules = useFieldRules();
  const form = useForm<PlatformLoginFormValues>({
    defaultValues: { email: "", password: "" },
  });

  const emailError = form.formState.errors.email?.message;
  const passwordError = form.formState.errors.password?.message;
  const serverError = emailError || passwordError ? null : errorMessage;

  useEffect(() => {
    if (errorMessage && !isPending) {
      form.setFocus("password");
    }
  }, [errorMessage, isPending, form]);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-screen flex-col pt-[var(--safe-top)] pb-[var(--safe-bottom)]"
    >
      <div className="flex items-center justify-end gap-2 px-6 pt-6">
        <LocaleSwitcher />
        <ThemeToggle />
      </div>

      <div className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
              <ChefHat className="size-7" />
            </div>
            <h1 className="mt-5 font-heading text-3xl font-bold tracking-tight">
              {t("title")}
            </h1>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              {t("subtitle")}
            </p>
          </div>

          <form
            onSubmit={form.handleSubmit((values) =>
              onSubmit({
                email: values.email,
                password: values.password,
                profileType: "platform_admin",
              }),
            )}
            noValidate
            className="mt-8 space-y-4 rounded-3xl border border-border/70 bg-card p-6 shadow-lg shadow-primary/8 sm:p-8"
          >
            <FieldGroup>
              <FieldLabel htmlFor="platform-login-email">
                {t("email")}
              </FieldLabel>
              <TextInput
                id="platform-login-email"
                type="email"
                autoComplete="email"
                placeholder={t("emailPlaceholder")}
                required
                aria-invalid={emailError || serverError ? true : undefined}
                aria-describedby={
                  emailError
                    ? "platform-login-email-error"
                    : serverError
                      ? "platform-login-error"
                      : undefined
                }
                {...form.register("email", rules.email())}
              />
              <FieldError
                id="platform-login-email-error"
                message={emailError}
              />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="platform-login-password">
                {t("password")}
              </FieldLabel>
              <PasswordInput
                id="platform-login-password"
                autoComplete="current-password"
                placeholder="••••••••"
                required
                aria-invalid={passwordError || serverError ? true : undefined}
                aria-describedby={
                  passwordError
                    ? "platform-login-password-error"
                    : serverError
                      ? "platform-login-error"
                      : undefined
                }
                {...form.register(
                  "password",
                  rules.password(MIN_LOGIN_PASSWORD_LENGTH),
                )}
              />
              <FieldError
                id="platform-login-password-error"
                message={passwordError}
              />
            </FieldGroup>

            {serverError ? (
              <p
                id="platform-login-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {serverError}
              </p>
            ) : null}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Spinner />
                  {t("submitting")}
                </>
              ) : (
                t("submit")
              )}
            </Button>
          </form>

          <p className="mt-6 flex flex-col items-center gap-2 pointer-coarse:gap-0 text-center text-sm">
            <Link
              href="/recuperar"
              className="inline-flex items-center font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline pointer-coarse:min-h-11"
            >
              {t("forgotPassword")}
            </Link>
            <Link
              href={helpHref({ back: "/admin" })}
              className="inline-flex items-center font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline pointer-coarse:min-h-11"
            >
              {t("helpLink")}
            </Link>
          </p>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              {t("restaurantPrompt")}
            </p>
            <Link
              href={restaurantLoginHref(getLastRestaurantSlug())}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "mt-2 rounded-full",
              )}
            >
              {t("restaurantLink")}
            </Link>
          </div>
          <p className="mt-6 text-center text-sm">
            <Link
              href="/"
              className="font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {t("backHome")}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
