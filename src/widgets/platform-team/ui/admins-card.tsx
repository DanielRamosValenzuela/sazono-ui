"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { platformTeamApi } from "@/shared/api/platform-team-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { formatAppDateTime } from "@/shared/lib/format";
import type { PlatformAdmin, PlatformAdminStatus } from "@/shared/types/platform-team";
import { ConfirmDialog, type ConfirmTone } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import {
  adminDisplayName,
  canManageAdmin,
  confirmValues,
  roleChangeTarget,
  statusChangeTarget,
} from "../lib/team-form";
import { platformTeamKeys } from "../lib/query-keys";

type ConfirmAction = "deactivate" | "activate" | "promote" | "demote";

type PendingChange = { admin: PlatformAdmin; action: ConfirmAction };

const STATUS_VARIANT: Record<PlatformAdminStatus, "success" | "info" | "neutral"> = {
  ACTIVE: "success",
  INVITED: "info",
  DISABLED: "neutral",
};

const CONFIRM_TONE: Record<ConfirmAction, ConfirmTone> = {
  deactivate: "warning",
  activate: "primary",
  promote: "destructive",
  demote: "warning",
};

const STRONG_CONFIRM: ReadonlySet<ConfirmAction> = new Set(["promote", "demote"]);

type AdminsCardProps = {
  accessToken: string;
  enabled: boolean;
};

export function AdminsCard({ accessToken, enabled }: AdminsCardProps) {
  const t = useTranslations("PlatformTeam");
  const tStatus = useTranslations("Shared.staffStatus");
  const tDeactivate = useTranslations("ConfirmActions.admin.platform-admin-deactivate");
  const tActivate = useTranslations("ConfirmActions.admin.platform-admin-activate");
  const tPromote = useTranslations("ConfirmActions.admin.platform-admin-promote");
  const tDemote = useTranslations("ConfirmActions.admin.platform-admin-demote");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<PendingChange | null>(null);

  const adminsQuery = useQuery({
    queryKey: platformTeamKeys.admins,
    enabled,
    queryFn: () => platformTeamApi.list(accessToken),
  });

  const updateMutation = useMutation({
    mutationFn: ({ admin, action }: PendingChange) =>
      platformTeamApi.update(
        accessToken,
        admin.id,
        action === "promote" || action === "demote"
          ? { role: roleChangeTarget(admin.role) }
          : { status: statusChangeTarget(admin.status) }
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: platformTeamKeys.admins });
      toast.success(t("updateSuccess"));
    },
    onError: async (error) => {
      toast.error(apiErrorMessage(error, t("updateError")));
      await queryClient.invalidateQueries({ queryKey: platformTeamKeys.admins });
    },
  });

  const admins = adminsQuery.data?.items ?? [];
  const confirmTexts = { deactivate: tDeactivate, activate: tActivate, promote: tPromote, demote: tDemote };
  const active = pending ? confirmTexts[pending.action] : null;
  const activeValues = pending
    ? confirmValues(pending.admin, (role) => t(`roles.${role}`))
    : null;

  const ask = (admin: PlatformAdmin, action: ConfirmAction) => setPending({ admin, action });

  return (
    <Card variant="plain" as="section" className="p-6">
      <div className="flex items-center gap-1.5">
        <h2 className="text-lg font-semibold">{t("adminsTitle")}</h2>
        <LazyInfoTip label={t("roleInfoLabel")} side="bottom">
          <p>{t("roleInfoOwner")}</p>
          <p className="mt-2">{t("roleInfoSupport")}</p>
        </LazyInfoTip>
      </div>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
        {t("adminsDescription")}
      </p>

      {adminsQuery.isError ? (
        <InlineAlert className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span>{t("adminsError")}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void adminsQuery.refetch()}
          >
            {t("retry")}
          </Button>
        </InlineAlert>
      ) : null}

      <div className="mt-5">
        {adminsQuery.isLoading ? (
          <div className="space-y-3" role="status" aria-label={t("tableLabel")}>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : admins.length === 0 && !adminsQuery.isError ? (
          <EmptyState description={t("adminsEmpty")} className="py-8" />
        ) : admins.length > 0 ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[46rem] text-sm">
                <caption className="sr-only">{t("tableLabel")}</caption>
                <thead>
                  <tr className="border-b border-border/70 text-left text-xs font-medium tracking-[0.06em] text-muted-foreground uppercase">
                    <th scope="col" className="px-3 py-3">{t("columnName")}</th>
                    <th scope="col" className="px-3 py-3">{t("columnEmail")}</th>
                    <th scope="col" className="px-3 py-3">{t("columnRole")}</th>
                    <th scope="col" className="px-3 py-3">{t("columnStatus")}</th>
                    <th scope="col" className="px-3 py-3">{t("columnCreated")}</th>
                    <th scope="col" className="px-3 py-3 text-right">{t("columnActions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {admins.map((admin) => (
                    <AdminRow
                      key={admin.id}
                      admin={admin}
                      locale={locale}
                      statusLabel={tStatus(admin.status)}
                      busy={updateMutation.isPending}
                      onAction={ask}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <ul aria-label={t("tableLabel")} className="space-y-3 md:hidden">
              {admins.map((admin) => (
                <AdminListItem
                  key={admin.id}
                  admin={admin}
                  locale={locale}
                  statusLabel={tStatus(admin.status)}
                  busy={updateMutation.isPending}
                  onAction={ask}
                />
              ))}
            </ul>
          </>
        ) : null}
      </div>

      {pending && active && activeValues ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setPending(null);
            }
          }}
          tone={CONFIRM_TONE[pending.action]}
          title={active("title")}
          description={active("description", activeValues)}
          confirmLabel={active("confirm")}
          isPending={updateMutation.isPending}
          typedWord={STRONG_CONFIRM.has(pending.action) ? active("typedWord") : undefined}
          impact={
            pending.action === "activate"
              ? undefined
              : active("impact", activeValues)
          }
          onConfirm={async () => {
            try {
              await updateMutation.mutateAsync(pending);
              setPending(null);
            } catch {
              setPending(null);
            }
          }}
        />
      ) : null}
    </Card>
  );
}

type AdminRowProps = {
  admin: PlatformAdmin;
  locale: string;
  statusLabel: string;
  busy: boolean;
  onAction: (admin: PlatformAdmin, action: ConfirmAction) => void;
};

function AdminRow({ admin, locale, statusLabel, busy, onAction }: AdminRowProps) {
  const t = useTranslations("PlatformTeam");
  const name = adminDisplayName(admin);

  return (
    <tr className="border-b border-border/50 align-top last:border-b-0">
      <td className="px-3 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{name}</span>
          {admin.isSelf ? <Badge variant="outline">{t("you")}</Badge> : null}
        </div>
      </td>
      <td className="px-3 py-3.5 break-all text-muted-foreground">{admin.email}</td>
      <td className="px-3 py-3.5">
        <RoleBadge role={admin.role} />
      </td>
      <td className="px-3 py-3.5">
        <Badge variant={STATUS_VARIANT[admin.status]}>{statusLabel}</Badge>
      </td>
      <td className="px-3 py-3.5 whitespace-nowrap text-muted-foreground">
        {formatAppDateTime(admin.createdAt, locale, { dateStyle: "medium" })}
      </td>
      <td className="px-3 py-3.5">
        <AdminActions admin={admin} busy={busy} onAction={onAction} idSuffix="table" align="end" />
      </td>
    </tr>
  );
}

function AdminListItem({ admin, locale, statusLabel, busy, onAction }: AdminRowProps) {
  const t = useTranslations("PlatformTeam");
  const name = adminDisplayName(admin);

  return (
    <li className="rounded-2xl border border-border/70 p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{name}</span>
        {admin.isSelf ? <Badge variant="outline">{t("you")}</Badge> : null}
      </div>
      <p className="mt-1 break-all text-muted-foreground">{admin.email}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <RoleBadge role={admin.role} />
        <Badge variant={STATUS_VARIANT[admin.status]}>{statusLabel}</Badge>
        <span className="text-xs text-muted-foreground">
          {t("columnCreated")}:{" "}
          {formatAppDateTime(admin.createdAt, locale, { dateStyle: "medium" })}
        </span>
      </div>
      <div className="mt-4">
        <AdminActions admin={admin} busy={busy} onAction={onAction} idSuffix="list" align="start" />
      </div>
    </li>
  );
}

function RoleBadge({ role }: { role: PlatformAdmin["role"] }) {
  const t = useTranslations("PlatformTeam");

  return (
    <Badge variant={role === "OWNER" ? "default" : "secondary"}>{t(`roles.${role}`)}</Badge>
  );
}

type AdminActionsProps = {
  admin: PlatformAdmin;
  busy: boolean;
  onAction: (admin: PlatformAdmin, action: ConfirmAction) => void;
  idSuffix: string;
  align: "start" | "end";
};

function AdminActions({ admin, busy, onAction, idSuffix, align }: AdminActionsProps) {
  const t = useTranslations("PlatformTeam");
  const name = adminDisplayName(admin);
  const manageable = canManageAdmin(admin);
  const hintId = `platform-team-self-${admin.id}-${idSuffix}`;
  const isDisabled = admin.status === "DISABLED";
  const roleAction: ConfirmAction = admin.role === "OWNER" ? "demote" : "promote";

  return (
    <>
      <div className={cn("flex flex-wrap gap-2", align === "end" ? "justify-end" : "justify-start")}>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!manageable || busy}
          aria-describedby={manageable ? undefined : hintId}
          aria-label={t(isDisabled ? "activateAria" : "deactivateAria", { name })}
          onClick={() => onAction(admin, isDisabled ? "activate" : "deactivate")}
        >
          {t(isDisabled ? "activate" : "deactivate")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!manageable || busy}
          aria-describedby={manageable ? undefined : hintId}
          aria-label={t("changeRoleAria", { name })}
          onClick={() => onAction(admin, roleAction)}
        >
          {t("changeRole")}
        </Button>
      </div>
      {manageable ? null : (
        <p
          id={hintId}
          className={cn(
            "mt-2 text-xs leading-5 text-muted-foreground",
            align === "end" ? "text-right" : "text-left",
          )}
        >
          {t("selfHint")}
        </p>
      )}
    </>
  );
}
