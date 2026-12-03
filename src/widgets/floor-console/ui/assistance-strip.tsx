"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BellRing, Check, Receipt } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { floorApi } from "@/shared/api/floor-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import type { FloorTable, TableAssistanceType } from "@/shared/types/floor";

type AssistanceStripProps = {
  tables: FloorTable[];
  accessToken: string;
  branchId: string;
  canAcknowledge: boolean;
  now: number;
  onOpenTable: (tableId: string) => void;
};

const ICONS = {
  WAITER: BellRing,
  BILL: Receipt,
} as const;

export function AssistanceStrip({
  tables,
  accessToken,
  branchId,
  canAcknowledge,
  now,
  onOpenTable,
}: AssistanceStripProps) {
  const t = useTranslations("FloorConsole");
  const queryClient = useQueryClient();

  const acknowledgeMutation = useMutation({
    mutationFn: (variables: { tableId: string; type?: TableAssistanceType }) =>
      floorApi.acknowledgeAssistance(
        accessToken,
        variables.tableId,
        variables.type
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["floor", "tables", branchId] }),
    onError: (error) =>
      toast.error(apiErrorMessage(error, t("assistAckError"))),
  });

  const pending = tables.filter(
    (table) => (table.assistanceRequests?.length ?? 0) > 0
  );

  if (pending.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={t("assistTitle")}
      className="space-y-2 rounded-3xl border border-warning/40 bg-warning/10 p-3"
    >
      <div className="flex items-center gap-2 px-1">
        <BellRing className="size-4 shrink-0 text-foreground" />
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground">
          {t("assistTitle")}
        </h2>
      </div>
      <ul className="grid gap-2 md:grid-cols-2">
        {pending.map((table) =>
          (table.assistanceRequests ?? []).map((request) => {
            const Icon = ICONS[request.type];
            const busy =
              acknowledgeMutation.isPending &&
              acknowledgeMutation.variables?.tableId === table.tableId &&
              acknowledgeMutation.variables.type === request.type;

            return (
              <li
                key={`${table.tableId}-${request.type}`}
                className="flex items-center gap-2 rounded-2xl border border-border/70 bg-card px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => onOpenTable(table.tableId)}
                  className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                >
                  <Icon className="size-4 shrink-0 text-primary" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">
                      {table.name} · {t(`assistType_${request.type}`)}
                    </span>
                    <span className="block text-xs text-muted-foreground tabular-nums">
                      {t("assistElapsed", {
                        minutes: Math.max(
                          0,
                          Math.floor(
                            (now - Date.parse(request.requestedAt)) / 60_000
                          )
                        ),
                      })}
                    </span>
                  </span>
                </button>
                {canAcknowledge ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-11 shrink-0"
                    disabled={acknowledgeMutation.isPending}
                    onClick={() =>
                      acknowledgeMutation.mutate({
                        tableId: table.tableId,
                        type: request.type,
                      })
                    }
                  >
                    {busy ? (
                      <Spinner className="size-3.5" />
                    ) : (
                      <Check className="size-3.5" />
                    )}
                    {t("assistAck")}
                  </Button>
                ) : null}
              </li>
            );
          })
        )}
      </ul>
    </section>
  );
}
