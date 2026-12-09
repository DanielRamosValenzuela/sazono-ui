"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Circle } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { cn } from "@/lib/utils";
import { platformTeamApi } from "@/shared/api/platform-team-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  PasswordInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import {
  adminDisplayName,
  checkPassword,
  MAX_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  STRONG_PASSWORD_LENGTH,
  toCreateRequest,
  validateTeamForm,
  type PasswordStrength,
  type TeamFormValues,
} from "../lib/team-form";
import { platformTeamKeys } from "../lib/query-keys";

type CreateSupportDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accessToken: string;
};

const EMPTY_VALUES: TeamFormValues = {
  email: "",
  firstName: "",
  lastName: "",
  password: "",
};

const STRENGTH_SEGMENTS: Record<PasswordStrength, number> = {
  empty: 0,
  weak: 1,
  fair: 2,
  strong: 3,
};

const STRENGTH_TONE: Record<PasswordStrength, string> = {
  empty: "bg-muted",
  weak: "bg-destructive",
  fair: "bg-warning",
  strong: "bg-success",
};

export function CreateSupportDialog({
  open,
  onOpenChange,
  accessToken,
}: CreateSupportDialogProps) {
  const t = useTranslations("PlatformTeam");
  const queryClient = useQueryClient();
  const [values, setValues] = useState<TeamFormValues>(EMPTY_VALUES);
  const [touched, setTouched] = useState<Partial<Record<keyof TeamFormValues, boolean>>>({});

  const errors = validateTeamForm(values);
  const hasErrors = Object.keys(errors).length > 0;

  const mutation = useMutation({
    mutationFn: () => platformTeamApi.create(accessToken, toCreateRequest(values)),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: platformTeamKeys.admins });
      toast.success(
        t("create.success", { name: adminDisplayName(created) })
      );
      setValues(EMPTY_VALUES);
      setTouched({});
      onOpenChange(false);
    },
  });

  const reset = () => {
    setValues(EMPTY_VALUES);
    setTouched({});
    mutation.reset();
  };

  const touch = (field: keyof TeamFormValues) =>
    setTouched((current) => ({ ...current, [field]: true }));

  const fieldError = (field: keyof TeamFormValues) => {
    const code = errors[field];

    if (!code || !touched[field]) {
      return null;
    }

    return t(`errors.${code}`, {
      min: MIN_PASSWORD_LENGTH,
      max: field === "password" ? MAX_PASSWORD_LENGTH : MAX_NAME_LENGTH,
    });
  };

  const bind = (field: keyof TeamFormValues) => ({
    value: values[field],
    "aria-invalid": Boolean(fieldError(field)),
    "aria-describedby": fieldError(field) ? `create-support-${field}-error` : undefined,
    onBlur: () => touch(field),
    onChange: (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [field]: event.target.value })),
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (hasErrors) {
      setTouched({ email: true, firstName: true, lastName: true, password: true });
      return;
    }

    mutation.mutate();
  };

  const renderError = (field: keyof TeamFormValues) => {
    const message = fieldError(field);

    return message ? (
      <p id={`create-support-${field}-error`} role="alert" className="text-xs text-destructive">
        {message}
      </p>
    ) : null;
  };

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
        <form className="grid gap-4" noValidate onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t("create.title")}</DialogTitle>
            <DialogDescription>{t("create.description")}</DialogDescription>
          </DialogHeader>

          {mutation.isError ? (
            <InlineAlert>{apiErrorMessage(mutation.error, t("create.error"))}</InlineAlert>
          ) : null}

          <FieldGroup>
            <FieldLabel htmlFor="create-support-email">{t("create.email")}</FieldLabel>
            <TextInput
              id="create-support-email"
              type="email"
              autoComplete="off"
              inputMode="email"
              {...bind("email")}
            />
            {renderError("email")}
          </FieldGroup>

          <div className="grid gap-4 sm:grid-cols-2">
            <FieldGroup>
              <FieldLabel htmlFor="create-support-firstName">
                {t("create.firstName")}
              </FieldLabel>
              <TextInput
                id="create-support-firstName"
                autoComplete="off"
                maxLength={MAX_NAME_LENGTH}
                {...bind("firstName")}
              />
              {renderError("firstName")}
            </FieldGroup>
            <FieldGroup>
              <FieldLabel htmlFor="create-support-lastName">
                {t("create.lastName")}
              </FieldLabel>
              <TextInput
                id="create-support-lastName"
                autoComplete="off"
                maxLength={MAX_NAME_LENGTH}
                {...bind("lastName")}
              />
              {renderError("lastName")}
            </FieldGroup>
          </div>

          <FieldGroup>
            <FieldLabel htmlFor="create-support-password">{t("create.password")}</FieldLabel>
            <PasswordInput
              id="create-support-password"
              autoComplete="new-password"
              maxLength={MAX_PASSWORD_LENGTH}
              {...bind("password")}
            />
            {renderError("password")}
            <FieldHint>{t("create.passwordHint")}</FieldHint>
            <PasswordRules password={values.password} />
          </FieldGroup>

          <FieldGroup>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-medium">{t("create.role")}</span>
              <LazyInfoTip label={t("roleInfoLabel")} side="bottom">
                <p>{t("roleInfoSupport")}</p>
              </LazyInfoTip>
            </div>
            <Badge variant="secondary">{t("roles.SUPPORT")}</Badge>
            <FieldHint>{t("create.roleHint")}</FieldHint>
          </FieldGroup>

          <DialogFooter className="flex-col-reverse gap-3 sm:flex-row-reverse sm:justify-start">
            <Button type="submit" size="lg" disabled={mutation.isPending}>
              {mutation.isPending ? <Spinner /> : null}
              {t("create.submit")}
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => {
                reset();
                onOpenChange(false);
              }}
            >
              {t("create.cancel")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PasswordRules({ password }: { password: string }) {
  const t = useTranslations("PlatformTeam.create");
  const checks = checkPassword(password);
  const typed = password.length > 0;
  const filled = STRENGTH_SEGMENTS[checks.strength];

  const rules = [
    {
      id: "length",
      ok: checks.lengthOk,
      required: true,
      label: t("ruleLength", { min: MIN_PASSWORD_LENGTH, max: MAX_PASSWORD_LENGTH }),
    },
    { id: "mixed", ok: checks.mixedOk, required: false, label: t("ruleMixed") },
    {
      id: "strong",
      ok: checks.longOrSymbolOk,
      required: false,
      label: t("ruleStrong", { length: STRONG_PASSWORD_LENGTH }),
    },
  ];

  return (
    <div className="mt-2 space-y-2 rounded-xl border border-border/70 bg-background/60 p-3">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1" aria-hidden="true">
          {[1, 2, 3].map((segment) => (
            <span
              key={segment}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                segment <= filled ? STRENGTH_TONE[checks.strength] : "bg-muted"
              )}
            />
          ))}
        </div>
        <p className="text-xs font-medium" aria-live="polite">
          <span className="sr-only">{t("strengthLabel")}: </span>
          {t(`strength.${checks.strength}`)}
        </p>
      </div>
      <p className="text-xs text-muted-foreground">{t("rulesTitle")}</p>
      <ul className="space-y-1 text-xs">
        {rules.map((rule) => (
          <li
            key={rule.id}
            className={cn(
              "flex items-start gap-1.5",
              rule.ok
                ? "text-success"
                : typed && rule.required
                  ? "text-destructive"
                  : "text-muted-foreground"
            )}
          >
            {rule.ok ? (
              <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Circle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            )}
            {rule.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
