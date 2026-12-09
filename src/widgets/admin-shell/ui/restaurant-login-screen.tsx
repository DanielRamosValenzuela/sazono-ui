"use client";

import { useEffect } from "react";
import { ChefHat } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Link } from "@/i18n/navigation";
import { helpHref } from "@/features/help/model/help-url";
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

type RestaurantLoginScreenProps = {
  restaurantName: string;
  restaurantSlug: string;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (values: LoginRequest) => void;
};

type RestaurantLoginFormValues = {
  email: string;
  password: string;
};

export function RestaurantLoginScreen({
  restaurantName,
  restaurantSlug,
  isPending,
  errorMessage,
  onSubmit,
}: RestaurantLoginScreenProps) {
  const t = useTranslations("RestaurantLoginScreen");
  const rules = useFieldRules();
  const form = useForm<RestaurantLoginFormValues>({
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
              {restaurantName}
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
                profileType: "staff",
                restaurantSlug,
              }),
            )}
            noValidate
            className="mt-8 space-y-4 rounded-3xl border border-border/70 bg-card p-6 shadow-lg shadow-primary/8 sm:p-8"
          >
            <FieldGroup>
              <FieldLabel htmlFor="restaurant-login-email">
                {t("email")}
              </FieldLabel>
              <TextInput
                id="restaurant-login-email"
                type="email"
                autoComplete="email"
                placeholder={t("emailPlaceholder")}
                required
                aria-invalid={emailError || serverError ? true : undefined}
                aria-describedby={
                  emailError
                    ? "restaurant-login-email-error"
                    : serverError
                      ? "restaurant-login-error"
                      : undefined
                }
                {...form.register("email", rules.email())}
              />
              <FieldError
                id="restaurant-login-email-error"
                message={emailError}
              />
            </FieldGroup>

            <FieldGroup>
              <FieldLabel htmlFor="restaurant-login-password">
                {t("password")}
              </FieldLabel>
              <PasswordInput
                id="restaurant-login-password"
                autoComplete="current-password"
                placeholder="••••••••"
                required
                aria-invalid={passwordError || serverError ? true : undefined}
                aria-describedby={
                  passwordError
                    ? "restaurant-login-password-error"
                    : serverError
                      ? "restaurant-login-error"
                      : undefined
                }
                {...form.register(
                  "password",
                  rules.password(MIN_LOGIN_PASSWORD_LENGTH),
                )}
              />
              <FieldError
                id="restaurant-login-password-error"
                message={passwordError}
              />
            </FieldGroup>

            {serverError ? (
              <p
                id="restaurant-login-error"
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
              href="/ingresar"
              className="inline-flex items-center font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline pointer-coarse:min-h-11"
            >
              {t("changeRestaurant")}
            </Link>
            <Link
              href={helpHref({
                audience: "waiter",
                back: `/r/${restaurantSlug}/login`,
              })}
              className="inline-flex items-center font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline pointer-coarse:min-h-11"
            >
              {t("helpLink")}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
