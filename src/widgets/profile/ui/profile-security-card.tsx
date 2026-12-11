"use client";

import { useState } from "react";
import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  getLastRestaurantSlug,
  restaurantLoginHref,
} from "@/features/admin-session/model/last-restaurant";
import { ChangePasswordDialog } from "@/features/admin-session/ui/change-password-dialog";
import { ChangePinDialog } from "@/features/admin-session/ui/change-pin-dialog";
import { useRouter } from "@/i18n/navigation";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import type { AuthenticatedProfile } from "@/shared/types/auth";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";

type ProfileSecurityCardProps = {
  user: AuthenticatedProfile;
  accessToken: string;
  readOnly: boolean;
  logoutEverywhere: () => Promise<void>;
};

type RowProps = {
  icon: typeof KeyRound;
  title: string;
  description: string;
  action: string;
  disabled: boolean;
  onClick: () => void;
};

function SecurityRow({ icon: Icon, title, description, action, disabled, onClick }: RowProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 py-4 first:pt-0 last:pb-0">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 basis-40">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs leading-5 text-muted-foreground">{description}</p>
      </div>
      <Button type="button" variant="outline" disabled={disabled} onClick={onClick}>
        {action}
      </Button>
    </div>
  );
}

export function ProfileSecurityCard({
  user,
  accessToken,
  readOnly,
  logoutEverywhere,
}: ProfileSecurityCardProps) {
  const t = useTranslations("Profile");
  const router = useRouter();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const isStaff = user.profileType === "staff";

  const handleSignOutEverywhere = async () => {
    try {
      await logoutEverywhere();
    } catch (error) {
      toast.error(apiErrorMessage(error, t("signOutAllError")));
      return;
    }
    setSignOutOpen(false);
    toast.success(t("signOutAllDone"));
    if (isStaff) {
      router.replace(restaurantLoginHref(getLastRestaurantSlug()));
    }
  };

  return (
    <Card variant="plain" className="rounded-3xl border border-border/70 bg-card p-5 sm:p-6">
      <h2 className="font-heading text-lg font-semibold">{t("securityTitle")}</h2>
      <div className="mt-4 divide-y divide-border/70">
        <SecurityRow
          icon={KeyRound}
          title={t("passwordTitle")}
          description={t("passwordHint")}
          action={t("passwordAction")}
          disabled={readOnly}
          onClick={() => setPasswordOpen(true)}
        />
        {isStaff ? (
          <SecurityRow
            icon={ShieldCheck}
            title={t("pinTitle")}
            description={user.hasPin ? t("pinSet") : t("pinMissing")}
            action={user.hasPin ? t("pinChange") : t("pinCreate")}
            disabled={readOnly}
            onClick={() => setPinOpen(true)}
          />
        ) : null}
        <SecurityRow
          icon={LogOut}
          title={t("signOutAllTitle")}
          description={t("signOutAllHint")}
          action={t("signOutAllAction")}
          disabled={readOnly}
          onClick={() => setSignOutOpen(true)}
        />
      </div>

      <ChangePasswordDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
        accessToken={accessToken}
      />
      <ChangePinDialog
        open={pinOpen}
        onOpenChange={setPinOpen}
        accessToken={accessToken}
        profileId={user.profileId}
      />
      <ConfirmDialog
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        title={t("signOutAllConfirmTitle")}
        description={t("signOutAllConfirmDescription")}
        confirmLabel={t("signOutAllAction")}
        tone="warning"
        onConfirm={handleSignOutEverywhere}
      />
    </Card>
  );
}
