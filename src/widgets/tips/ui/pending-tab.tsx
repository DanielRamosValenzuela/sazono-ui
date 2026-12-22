"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { HandCoins } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { tipLedgerApi } from "@/shared/api/tip-ledger-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import type { TipOverview } from "@/shared/types/tips";
import { EmptyState } from "@/shared/ui/empty-state";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { LazyInfoTip } from "@/shared/ui/lazy-info-tip";
import { SettleDialog, type SettleTarget } from "./settle-dialog";
import { BucketSummary, TipSection, useTipDates } from "./tip-parts";

export function PendingTab({
  token,
  branchId,
}: {
  token: string;
  branchId: string;
}) {
  const t = useTranslations("TipsAdmin.pending");
  const tTips = useTranslations("Tips");
  const dates = useTipDates();
  const [target, setTarget] = useState<SettleTarget | null>(null);
  const query = useQuery({
    queryKey: ["tip-ledger", branchId, "overview"],
    queryFn: () => tipLedgerApi.overview(token, branchId),
  });

  if (query.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-3xl" />
        <Skeleton className="h-40 w-full rounded-3xl" />
      </div>
    );
  }

  if (!query.data) {
    return (
      <InlineAlert>{apiErrorMessage(query.error, t("error"))}</InlineAlert>
    );
  }

  const { people, pools, unassigned, currency, asOf } = query.data;
  const hasUnassigned =
    unassigned.payments > 0 || Number(unassigned.refundedAfterDelivery) < 0;
  const register = async (
    pick: (fresh: TipOverview) => SettleTarget | null,
  ) => {
    const { data, error, isError } = await query.refetch();

    if (isError || !data) {
      toast.error(apiErrorMessage(error, t("error")));
      return;
    }

    setTarget(pick(data));
  };

  return (
    <div className="space-y-6">
      <p className="text-xs leading-5 text-muted-foreground">
        {t("asOf", { date: dates.moment(asOf) })}
      </p>

      <TipSection
        title={
          <>
            {t("peopleTitle")}
            <LazyInfoTip label={t("peopleTipLabel")}>{t("peopleTip")}</LazyInfoTip>
          </>
        }
        description={t("peopleDescription")}
      >
        {people.length === 0 ? (
          <EmptyState icon={<HandCoins />} description={t("peopleEmpty")} />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {people.map((person) => (
              <li
                key={person.staffUserId}
                className="flex flex-col gap-3 rounded-2xl border border-border/70 p-4"
              >
                <p className="font-medium break-words">
                  {person.name ?? tTips("noName")}
                </p>
                <BucketSummary bucket={person} currency={currency} />
                {person.payments > 0 ? (
                  <Button
                    type="button"
                    className="mt-auto h-11"
                    aria-label={t("registerNamed", {
                      name: person.name ?? tTips("noName"),
                    })}
                    disabled={query.isFetching}
                    onClick={() =>
                      void register((fresh) => {
                        const current = fresh.people.find(
                          (entry) =>
                            entry.staffUserId === person.staffUserId &&
                            entry.payments > 0,
                        );

                        return current
                          ? { kind: "OWN", person: current, asOf: fresh.asOf }
                          : null;
                      })
                    }
                  >
                    {t("register")}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </TipSection>

      {pools.map((pool) => {
        const { id, version, scope, splitMethod, status } = pool.agreement;

        return (
          <TipSection
            key={id}
            title={
              <>
                {t("poolTitle", { version })}
                <LazyInfoTip label={t("poolTipLabel")}>
                  {t("poolTip")}
                </LazyInfoTip>
              </>
            }
            description={
              <>
                {t("poolDescription", {
                  scope: tTips(`scope.${scope}`),
                  split: tTips(`split.${splitMethod}`),
                })}
                {status === "ENDED" ? ` ${t("poolEnded")}` : null}
              </>
            }
          >
            <BucketSummary bucket={pool} currency={currency} />
            {pool.payments > 0 ? (
              <Button
                type="button"
                className="h-11"
                aria-label={t("distributeNamed", { version })}
                disabled={query.isFetching}
                onClick={() =>
                  void register((fresh) => {
                    const current = fresh.pools.find(
                      (entry) =>
                        entry.agreement.id === id && entry.payments > 0,
                    );

                    return current
                      ? { kind: "POOL", pool: current, asOf: fresh.asOf }
                      : null;
                  })
                }
              >
                {t("distribute")}
              </Button>
            ) : null}
          </TipSection>
        );
      })}

      {hasUnassigned ? (
        <TipSection
          title={t("unassignedTitle")}
          description={t("unassignedDescription")}
        >
          <BucketSummary bucket={unassigned} currency={currency} />
        </TipSection>
      ) : null}

      {target ? (
        <SettleDialog
          target={target}
          token={token}
          branchId={branchId}
          currency={currency}
          onClose={() => setTarget(null)}
        />
      ) : null}
    </div>
  );
}
