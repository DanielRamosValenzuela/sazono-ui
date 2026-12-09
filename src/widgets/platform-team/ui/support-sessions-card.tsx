"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { History } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { platformTeamApi, SUPPORT_SESSIONS_LIMIT } from "@/shared/api/platform-team-api";
import { supportSessionsApi } from "@/shared/api/support-sessions-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { formatAppDateTime } from "@/shared/lib/format";
import type { SupportSessionItem, SupportSessionStatus } from "@/shared/types/platform-team";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { adminDisplayName } from "../lib/team-form";
import { platformTeamKeys } from "../lib/query-keys";

const STATUS_VARIANT: Record<SupportSessionStatus, "success" | "neutral" | "warning"> = {
  ACTIVE: "success",
  ENDED: "neutral",
  EXPIRED: "warning",
};

const DATE_TIME = { dateStyle: "medium", timeStyle: "short" } as const;

type SupportSessionsCardProps = {
  accessToken: string;
  enabled: boolean;
};

export function SupportSessionsCard({ accessToken, enabled }: SupportSessionsCardProps) {
  const t = useTranslations("PlatformTeam");
  const tEnd = useTranslations("ConfirmActions.admin.platform-support-session-end");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<SupportSessionItem | null>(null);

  const sessionsQuery = useQuery({
    queryKey: platformTeamKeys.supportSessions,
    enabled,
    queryFn: () =>
      platformTeamApi.listSupportSessions(accessToken, { limit: SUPPORT_SESSIONS_LIMIT }),
  });

  const endMutation = useMutation({
    mutationFn: (session: SupportSessionItem) =>
      supportSessionsApi.end(accessToken, session.sessionId),
    onSuccess: () => {
      toast.success(t("sessionEndSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("sessionEndError")));
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: platformTeamKeys.supportSessions }),
  });

  const sessions = sessionsQuery.data?.items ?? [];
  const onEnd = enabled ? setPending : undefined;

  return (
    <Card variant="plain" as="section" className="p-6">
      <div className="flex items-center gap-1.5">
        <h2 className="text-lg font-semibold">{t("sessionsTitle")}</h2>
        <LazyInfoTip label={t("sessionsTipLabel")} side="bottom">
          <p>{t("sessionsTipText")}</p>
        </LazyInfoTip>
      </div>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
        {t("sessionsDescription", { count: SUPPORT_SESSIONS_LIMIT })}
      </p>

      {sessionsQuery.isError ? (
        <InlineAlert className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span>{t("sessionsError")}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void sessionsQuery.refetch()}
          >
            {t("retry")}
          </Button>
        </InlineAlert>
      ) : null}

      <div className="mt-5">
        {sessionsQuery.isLoading ? (
          <div className="space-y-3" role="status" aria-label={t("sessionsTableLabel")}>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : sessions.length === 0 && !sessionsQuery.isError ? (
          <EmptyState
            icon={<History />}
            title={t("sessionsEmptyTitle")}
            description={t("sessionsEmptyDescription")}
            className="py-8"
          />
        ) : sessions.length > 0 ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[46rem] text-sm">
                <caption className="sr-only">{t("sessionsTableLabel")}</caption>
                <thead>
                  <tr className="border-b border-border/70 text-left text-xs font-medium tracking-[0.06em] text-muted-foreground uppercase">
                    <th scope="col" className="px-3 py-3">{t("sessionsColumnOperator")}</th>
                    <th scope="col" className="px-3 py-3">{t("sessionsColumnRestaurant")}</th>
                    <th scope="col" className="px-3 py-3">{t("sessionsColumnReason")}</th>
                    <th scope="col" className="px-3 py-3">{t("sessionsColumnStarted")}</th>
                    <th scope="col" className="px-3 py-3">{t("sessionsColumnEnd")}</th>
                    <th scope="col" className="px-3 py-3 text-right">{t("columnActions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((session) => (
                    <SessionRow
                      key={session.sessionId}
                      session={session}
                      locale={locale}
                      busy={endMutation.isPending}
                      onEnd={onEnd}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <ul aria-label={t("sessionsTableLabel")} className="space-y-3 md:hidden">
              {sessions.map((session) => (
                <SessionListItem
                  key={session.sessionId}
                  session={session}
                  locale={locale}
                  busy={endMutation.isPending}
                  onEnd={onEnd}
                />
              ))}
            </ul>
          </>
        ) : null}
      </div>

      {pending ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setPending(null);
            }
          }}
          tone="warning"
          title={tEnd("title")}
          description={tEnd("description", {
            name: adminDisplayName(pending.operator),
            restaurant: pending.restaurant.name,
          })}
          impact={tEnd("impact")}
          confirmLabel={tEnd("confirm")}
          isPending={endMutation.isPending}
          onConfirm={async () => {
            await endMutation.mutateAsync(pending).catch(() => undefined);
            setPending(null);
          }}
        />
      ) : null}
    </Card>
  );
}

type SessionItemProps = {
  session: SupportSessionItem;
  locale: string;
  busy: boolean;
  onEnd: ((session: SupportSessionItem) => void) | undefined;
};

function sessionEndDetail(
  session: SupportSessionItem,
  locale: string,
  expiresLabel: (date: string) => string,
) {
  return session.status === "ACTIVE"
    ? expiresLabel(formatAppDateTime(session.expiresAt, locale, DATE_TIME))
    : formatAppDateTime(session.endedAt ?? session.expiresAt, locale, DATE_TIME);
}

function EndSessionButton({
  session,
  busy,
  onEnd,
}: Pick<SessionItemProps, "session" | "busy" | "onEnd">) {
  const t = useTranslations("PlatformTeam");

  if (!onEnd || session.status !== "ACTIVE") {
    return null;
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={busy}
      aria-label={t("sessionEndAria", {
        name: adminDisplayName(session.operator),
        restaurant: session.restaurant.name,
      })}
      onClick={() => onEnd(session)}
    >
      {t("sessionEnd")}
    </Button>
  );
}

function SessionRow({ session, locale, busy, onEnd }: SessionItemProps) {
  const t = useTranslations("PlatformTeam");
  const endDetail = sessionEndDetail(session, locale, (date) => t("sessionExpiresAt", { date }));

  return (
    <tr className="border-b border-border/50 align-top last:border-b-0">
      <td className="px-3 py-3.5 font-medium">{adminDisplayName(session.operator)}</td>
      <td className="px-3 py-3.5">{session.restaurant.name}</td>
      <td className="max-w-xs px-3 py-3.5 break-words text-muted-foreground">
        <span className="line-clamp-3" title={session.reason}>
          {session.reason}
        </span>
      </td>
      <td className="px-3 py-3.5 whitespace-nowrap text-muted-foreground">
        {formatAppDateTime(session.startedAt, locale, DATE_TIME)}
      </td>
      <td className="px-3 py-3.5">
        <div className="flex flex-col items-start gap-1">
          <Badge variant={STATUS_VARIANT[session.status]}>
            {t(`sessionStatus.${session.status}`)}
          </Badge>
          <span className="text-xs whitespace-nowrap text-muted-foreground">{endDetail}</span>
        </div>
      </td>
      <td className="px-3 py-3.5 text-right">
        <EndSessionButton session={session} busy={busy} onEnd={onEnd} />
      </td>
    </tr>
  );
}

function SessionListItem({ session, locale, busy, onEnd }: SessionItemProps) {
  const t = useTranslations("PlatformTeam");
  const endDetail = sessionEndDetail(session, locale, (date) => t("sessionExpiresAt", { date }));

  return (
    <li className="rounded-2xl border border-border/70 p-4 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="font-medium">{adminDisplayName(session.operator)}</span>
        <Badge variant={STATUS_VARIANT[session.status]}>
          {t(`sessionStatus.${session.status}`)}
        </Badge>
      </div>
      <p className="mt-1">{session.restaurant.name}</p>
      <p className="mt-2 line-clamp-3 break-words text-muted-foreground" title={session.reason}>
        {session.reason}
      </p>
      <dl className="mt-3 grid gap-1 text-xs text-muted-foreground">
        <div className="flex gap-1">
          <dt>{t("sessionsColumnStarted")}:</dt>
          <dd>{formatAppDateTime(session.startedAt, locale, DATE_TIME)}</dd>
        </div>
        <div className="flex gap-1">
          <dt>{t("sessionsColumnEnd")}:</dt>
          <dd>{endDetail}</dd>
        </div>
      </dl>
      {onEnd && session.status === "ACTIVE" ? (
        <div className="mt-4">
          <EndSessionButton session={session} busy={busy} onEnd={onEnd} />
        </div>
      ) : null}
    </li>
  );
}
