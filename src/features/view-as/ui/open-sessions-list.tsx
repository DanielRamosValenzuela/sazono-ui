"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supportSessionsApi } from "@/shared/api/support-sessions-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { formatAppDateTime } from "@/shared/lib/format";
import { InlineAlert } from "@/shared/ui/inline-alert";

const DATE_TIME = { dateStyle: "medium", timeStyle: "short" } as const;
const TIME = { timeStyle: "short" } as const;

export const OPEN_SESSIONS_KEY = ["platform", "support-sessions", "mine"] as const;

type OpenSessionsListProps = {
  accessToken: string;
};

export function OpenSessionsList({ accessToken }: OpenSessionsListProps) {
  const t = useTranslations("ViewAs.dialog");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: OPEN_SESSIONS_KEY,
    queryFn: () => supportSessionsApi.listMine(accessToken),
    staleTime: 0,
  });
  const endMutation = useMutation({
    mutationFn: (sessionId: string) =>
      supportSessionsApi.end(accessToken, sessionId),
    onSuccess: () => toast.success(t("limitEnded")),
    onError: (error) => toast.error(apiErrorMessage(error, t("limitEndError"))),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: OPEN_SESSIONS_KEY }),
  });
  const active = (query.data?.items ?? []).filter(
    (session) => session.status === "ACTIVE",
  );

  return (
    <section
      aria-labelledby="view-as-open-sessions"
      aria-busy={query.isPending}
      className="grid gap-3 rounded-2xl border border-border/70 bg-background/60 p-4"
    >
      <div>
        <h3 id="view-as-open-sessions" className="text-sm font-semibold">
          {t("limitTitle")}
        </h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          {t("limitHint")}
        </p>
      </div>
      {query.isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : query.isError ? (
        <InlineAlert className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-xs">
          <span>{t("limitLoadError")}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void query.refetch()}
          >
            {t("limitRetry")}
          </Button>
        </InlineAlert>
      ) : active.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("limitEmpty")}</p>
      ) : (
        <ul className="grid gap-2">
          {active.map((session) => (
            <li
              key={session.sessionId}
              className="flex flex-col gap-2 rounded-xl border border-border/70 bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 text-sm">
                <p className="font-medium break-words">{session.restaurant.name}</p>
                <p className="mt-0.5 line-clamp-2 text-xs break-words text-muted-foreground">
                  {session.reason}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t("limitTimes", {
                    started: formatAppDateTime(session.startedAt, locale, DATE_TIME),
                    expires: formatAppDateTime(session.expiresAt, locale, TIME),
                  })}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full shrink-0 sm:w-auto"
                disabled={endMutation.isPending}
                aria-label={t("limitEndAria", { restaurant: session.restaurant.name })}
                onClick={() => endMutation.mutate(session.sessionId)}
              >
                {t("limitEnd")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
