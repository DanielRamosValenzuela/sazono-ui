"use client";

import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { useRoleLabel } from "@/shared/lib/role-label";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { FieldGroup, FieldLabel } from "@/shared/ui/form-controls";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ProfileDetailsCard } from "./profile-details-card";
import { ProfileSecurityCard } from "./profile-security-card";
import { ThemeSelect } from "./theme-select";

export function ProfilePage() {
  const t = useTranslations("Profile");
  const tShell = useTranslations("AdminShell");
  const roleLabels = useRoleLabel();
  const session = useAdminSession();
  const user = session.user;

  if (!session.isClientReady || !user || !session.accessToken) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96 w-full rounded-3xl" />
      </div>
    );
  }

  const readOnly = Boolean(user.viewAs);
  const role = session.isPlatformAdmin
    ? roleLabels.label(session.isPlatformSupport ? "PLATFORM_SUPPORT" : "PLATFORM_ADMIN")
    : user.branchRoles.length > 0
      ? roleLabels.labels(user.branchRoles.map((branchRole) => branchRole.role))
      : tShell("noRoleYet");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="font-heading text-3xl font-bold tracking-tight">{t("pageTitle")}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {user.firstName} {user.lastName} · {role}
        </p>
      </header>

      {readOnly ? (
        <InlineAlert className="rounded-2xl px-4 py-3 text-sm">{t("readOnly")}</InlineAlert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
        <ProfileDetailsCard
          key={user.profileId}
          user={user}
          accessToken={session.accessToken}
          readOnly={readOnly}
        />
        <div className="space-y-6">
          <ProfileSecurityCard
            user={user}
            accessToken={session.accessToken}
            readOnly={readOnly}
            logoutEverywhere={session.logoutEverywhere}
          />
          <Card variant="plain" className="rounded-3xl border border-border/70 bg-card p-5 sm:p-6">
            <h2 className="font-heading text-lg font-semibold">{t("preferencesTitle")}</h2>
            <div className="mt-4 space-y-4">
              <FieldGroup>
                <FieldLabel htmlFor="profile-language">{t("language")}</FieldLabel>
                <LocaleSwitcher variant="field" id="profile-language" />
              </FieldGroup>
              <FieldGroup>
                <FieldLabel htmlFor="profile-theme">{t("theme")}</FieldLabel>
                <ThemeSelect id="profile-theme" />
              </FieldGroup>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
