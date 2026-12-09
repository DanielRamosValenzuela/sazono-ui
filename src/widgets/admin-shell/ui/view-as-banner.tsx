"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { exitViewAs } from "@/features/view-as/model/exit-view-as";
import { getApiErrorCode } from "@/shared/lib/api-error-code";
import { useCountdown } from "@/shared/lib/use-countdown";
import { stripViewAsParam } from "@/shared/lib/view-as-handoff";
import type { ViewAsInfo } from "@/shared/types/auth";

type ViewAsBannerProps = {
  viewAs: ViewAsInfo;
};

export function ViewAsBanner({ viewAs }: ViewAsBannerProps) {
  const t = useTranslations("ViewAs.banner");
  const queryClient = useQueryClient();
  const [exiting, setExiting] = useState(false);
  const countdown = useCountdown(Date.parse(viewAs.expiresAt));

  useEffect(() => {
    stripViewAsParam();
  }, []);

  useEffect(() => {
    const notifyForbidden = (error: unknown) => {
      if (getApiErrorCode(error) === "IMPERSONATION_FORBIDDEN") {
        toast.info(t("forbidden"), { id: "view-as-forbidden" });
      }
    };
    const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error") {
        notifyForbidden(event.action.error);
      }
    });
    const unsubscribeMutations = queryClient
      .getMutationCache()
      .subscribe((event) => {
        if (event.type === "updated" && event.action.type === "error") {
          notifyForbidden(event.action.error);
        }
      });

    return () => {
      unsubscribeQueries();
      unsubscribeMutations();
    };
  }, [queryClient, t]);

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-amber-500/40 bg-amber-500/15 px-4 py-2 text-sm font-medium text-amber-900 dark:text-amber-200"
    >
      <Eye className="size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0">
        {t("label", { restaurant: viewAs.restaurantName })}
        {" · "}
        {t("readOnly")}
        {" · "}
        <span aria-live="off" className="tabular-nums">
          {t("expiresIn", { time: countdown.label })}
        </span>
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="ml-auto"
        disabled={exiting}
        onClick={() => {
          setExiting(true);
          void exitViewAs(queryClient);
        }}
      >
        {exiting ? <Spinner /> : null}
        {t("exit")}
      </Button>
    </div>
  );
}
