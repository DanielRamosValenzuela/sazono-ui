"use client";

import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import { authApi } from "@/shared/api/auth-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import type { AuthenticatedProfile } from "@/shared/types/auth";
import {
  FieldGroup,
  FieldHint,
  FieldLabel,
  TextInput,
} from "@/shared/ui/form-controls";
import { PhoneInput } from "@/shared/ui/masked-inputs";
import { displayPhone } from "@/shared/lib/input-masks";
import {
  resizeImageForUpload,
  UPLOAD_IMAGE_MAX_BYTES,
} from "@/shared/lib/resize-image";
import { UserAvatar } from "@/shared/ui/user-avatar";

const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PHONE_PATTERN = /^\+?[0-9 ()-]{6,32}$/;
const NAME_MAX_LENGTH = 80;

type ProfileDetailsCardProps = {
  user: AuthenticatedProfile;
  accessToken: string;
  readOnly: boolean;
};

export function ProfileDetailsCard({
  user,
  accessToken,
  readOnly,
}: ProfileDetailsCardProps) {
  const t = useTranslations("Profile");
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [phone, setPhone] = useState(() => displayPhone(user.phone));

  const applyProfile = (profile: AuthenticatedProfile) => {
    useAdminSessionStore.getState().syncUser(profile);
    queryClient.setQueryData(["session", "me"], profile);
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      authApi.updateProfile(accessToken, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim() === "" ? null : phone.trim(),
      }),
    onSuccess: (profile) => {
      applyProfile(profile);
      setFirstName(profile.firstName);
      setLastName(profile.lastName);
      setPhone(displayPhone(profile.phone));
      toast.success(t("saved"));
    },
    onError: (error) => toast.error(apiErrorMessage(error, t("saveError"))),
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => authApi.uploadAvatar(accessToken, file),
    onSuccess: (profile) => {
      applyProfile(profile);
      toast.success(t("photoSaved"));
    },
    onError: (error) => toast.error(apiErrorMessage(error, t("photoError"))),
  });

  const removeMutation = useMutation({
    mutationFn: () => authApi.removeAvatar(accessToken),
    onSuccess: (profile) => {
      applyProfile(profile);
      toast.success(t("photoRemoved"));
    },
    onError: (error) => toast.error(apiErrorMessage(error, t("photoError"))),
  });

  const pickFile = (file: File | undefined) => {
    if (!file) {
      return;
    }
    if (!AVATAR_TYPES.includes(file.type)) {
      toast.error(t("photoType"));
      return;
    }
    void resizeImageForUpload(file).then((prepared) => {
      if (prepared.size > UPLOAD_IMAGE_MAX_BYTES) {
        toast.error(t("photoSize"));
        return;
      }
      uploadMutation.mutate(prepared);
    });
  };

  const phoneInvalid = phone.trim() !== "" && !PHONE_PATTERN.test(phone.trim());
  const namesValid = firstName.trim() !== "" && lastName.trim() !== "";
  const dirty =
    firstName.trim() !== user.firstName ||
    lastName.trim() !== user.lastName ||
    phone.trim() !== displayPhone(user.phone);
  const canSave = dirty && namesValid && !phoneInvalid && !saveMutation.isPending;
  const photoBusy = uploadMutation.isPending || removeMutation.isPending;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (canSave) {
      saveMutation.mutate();
    }
  };

  const discard = () => {
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setPhone(displayPhone(user.phone));
  };

  return (
    <Card variant="plain" className="rounded-3xl border border-border/70 bg-card p-5 sm:p-6">
      <fieldset disabled={readOnly} className="min-w-0 space-y-6">
        <div>
          <h2 className="font-heading text-lg font-semibold">{t("detailsTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("detailsHint")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="relative">
            <UserAvatar
              size="lg"
              firstName={user.firstName}
              lastName={user.lastName}
              avatarUrl={user.avatarUrl}
            />
            {photoBusy ? (
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-background/70">
                <Spinner />
              </span>
            ) : null}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={photoBusy}
                onClick={() => fileInput.current?.click()}
              >
                <Camera className="size-4" />
                {user.avatarUrl ? t("photoChange") : t("photoAdd")}
              </Button>
              {user.avatarUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={photoBusy}
                  onClick={() => removeMutation.mutate()}
                >
                  <Trash2 className="size-4" />
                  {t("photoRemove")}
                </Button>
              ) : null}
            </div>
            <FieldHint>{t("photoHint")}</FieldHint>
            <input
              ref={fileInput}
              type="file"
              accept={AVATAR_TYPES.join(",")}
              className="sr-only"
              tabIndex={-1}
              aria-label={t("photoChange")}
              onChange={(event) => {
                pickFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </div>
        </div>

        <form className="grid gap-4" onSubmit={submit} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldGroup>
              <FieldLabel htmlFor="profile-first-name">{t("firstName")}</FieldLabel>
              <TextInput
                id="profile-first-name"
                autoComplete="given-name"
                maxLength={NAME_MAX_LENGTH}
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
              />
            </FieldGroup>
            <FieldGroup>
              <FieldLabel htmlFor="profile-last-name">{t("lastName")}</FieldLabel>
              <TextInput
                id="profile-last-name"
                autoComplete="family-name"
                maxLength={NAME_MAX_LENGTH}
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
              />
            </FieldGroup>
          </div>

          <FieldGroup>
            <FieldLabel htmlFor="profile-email">{t("email")}</FieldLabel>
            <TextInput id="profile-email" type="email" value={user.email} readOnly disabled />
            <FieldHint>{t("emailHint")}</FieldHint>
          </FieldGroup>

          <FieldGroup>
            <FieldLabel htmlFor="profile-phone">{t("phone")}</FieldLabel>
            <PhoneInput
              id="profile-phone"
              autoComplete="tel"
              maxLength={32}
              aria-invalid={phoneInvalid}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
            <FieldHint className={phoneInvalid ? "text-destructive" : undefined}>
              {phoneInvalid ? t("phoneInvalid") : t("phoneHint")}
            </FieldHint>
          </FieldGroup>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {dirty ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={saveMutation.isPending}
                onClick={discard}
              >
                {t("discard")}
              </Button>
            ) : null}
            <Button type="submit" size="lg" disabled={!canSave}>
              {saveMutation.isPending ? <Spinner /> : null}
              {t("save")}
            </Button>
          </div>
        </form>
      </fieldset>
    </Card>
  );
}
