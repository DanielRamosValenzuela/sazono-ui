"use client";

import { useEffect } from "react";
import { ChefHat } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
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
  const form = useForm<PlatformLoginFormValues>({
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (errorMessage && !isPending) {
      form.setFocus("password");
    }
  }, [errorMessage, isPending, form]);

  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-screen flex-col pt-[var(--safe-top)] pb-[var(--safe-bottom)]">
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
              })
            )}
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
                aria-invalid={errorMessage ? true : undefined}
                {...form.register("email")}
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
                aria-invalid={errorMessage ? true : undefined}
                {...form.register("password")}
              />
            </FieldGroup>

            {errorMessage ? (
              <p role="alert" className="text-sm text-destructive">
                {errorMessage}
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

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">{t("restaurantPrompt")}</p>
            <Link
              href={restaurantLoginHref(getLastRestaurantSlug())}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "mt-2 rounded-full"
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
