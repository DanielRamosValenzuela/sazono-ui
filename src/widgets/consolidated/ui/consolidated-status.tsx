"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { consolidatedApi } from "@/shared/api/consolidated-api";
import { ATTENTION_KINDS, type AttentionKind } from "@/shared/types/analytics";
import { InlineAlert } from "@/shared/ui/inline-alert";

function isKnownKind(kind: string): kind is AttentionKind {
  return (ATTENTION_KINDS as readonly string[]).includes(kind);
}

type ConsolidatedStatusProps = {
  token: string | null;
  branchIds: string | undefined;
  enabled: boolean;
};

export function ConsolidatedStatus({
  token,
  branchIds,
  enabled,
}: ConsolidatedStatusProps) {
  const t = useTranslations("Consolidated");
  const tAttention = useTranslations("RestaurantOverview.attention");
  const query = useQuery({
    queryKey: ["admin", "consolidated", "status", branchIds ?? "all"],
    enabled: enabled && Boolean(token),
    refetchInterval: 60_000,
    retry: false,
    queryFn: () => consolidatedApi.getStatus(token!, branchIds),
  });
  const status = query.data;

  return (
    <section aria-label={t("statusTitle")} className="space-y-4">
      <h2 className="text-lg font-semibold">{t("statusTitle")}</h2>
      {query.isError ? (
        <InlineAlert className="rounded-2xl px-4 py-3 text-sm">
          {t("statusUnavailable")}
        </InlineAlert>
      ) : !status ? (
        <div
          aria-busy="true"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <Skeleton className="h-32 w-full rounded-3xl" />
          <Skeleton className="h-32 w-full rounded-3xl max-sm:hidden" />
          <Skeleton className="h-32 w-full rounded-3xl max-xl:hidden" />
        </div>
      ) : (
        <>
          {status.paymentAccountErrors > 0 ? (
            <InlineAlert
              tone="warning"
              className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm"
            >
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {tAttention("kinds.PAYMENT_ACCOUNT_ERROR", {
                  count: status.paymentAccountErrors,
                })}
              </span>
            </InlineAlert>
          ) : null}
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {status.branches.map((branch) => {
              const items = branch.attention.items.filter((item) =>
                isKnownKind(item.kind),
              );

              return (
                <li
                  key={branch.branchId}
                  className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm"
                >
                  <h3 className="truncate font-semibold">{branch.name}</h3>
                  <p className="mt-2 text-sm">
                    {t("statusOpenSessions", { count: branch.openSessions })}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("statusTables", {
                      occupied: branch.occupiedTables,
                      total: branch.totalTables,
                    })}
                  </p>
                  {items.length === 0 ? (
                    <p className="mt-3 flex items-center gap-1.5 text-sm text-success">
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      {t("statusAllClear")}
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-1.5">
                      {items.map((item) => (
                        <li
                          key={item.kind}
                          className="flex items-start gap-1.5 text-sm text-warning"
                        >
                          <TriangleAlert
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {tAttention(`kinds.${item.kind}`, {
                              count: item.count,
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
