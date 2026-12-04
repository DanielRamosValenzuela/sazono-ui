"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { adminApi } from "@/shared/api/admin-api";
import {
  ATTENTION_KINDS,
  type AttentionItem,
  type AttentionKind,
} from "@/shared/types/analytics";
import { Link } from "@/i18n/navigation";

const REFETCH_MS = 60_000;

const ATTENTION_LINKS: Record<AttentionKind, string> = {
  TAX_DOCUMENTS_FAILED: "/admin/invoicing",
  PRINTERS_OFFLINE: "/admin/impresion",
  TERMINAL_CHARGES_UNKNOWN: "/admin/terminales",
  PAYMENT_ACCOUNT_ERROR: "/admin/payments",
  STALE_TABLES: "/staff",
  UNAVAILABLE_MENU_ITEMS: "/staff/menu",
};

function isKnownKind(kind: string): kind is AttentionKind {
  return ATTENTION_KINDS.some((entry) => entry === kind);
}

type AttentionPanelProps = {
  token: string | null;
  branchId: string | null;
  enabled: boolean;
};

export function AttentionPanel({
  token,
  branchId,
  enabled,
}: AttentionPanelProps) {
  const t = useTranslations("RestaurantOverview.attention");
  const query = useQuery({
    queryKey: ["admin", "branch-attention", branchId],
    enabled: enabled && Boolean(token) && Boolean(branchId),
    retry: false,
    refetchInterval: REFETCH_MS,
    queryFn: () => adminApi.getBranchAttention(token!, branchId!),
  });

  const items: Array<AttentionItem & { kind: AttentionKind }> = (
    query.data?.items ?? []
  ).filter(
    (item): item is AttentionItem & { kind: AttentionKind } =>
      item.count > 0 && isKnownKind(item.kind),
  );

  const [expanded, setExpanded] = useState(false);
  const total = items.reduce((sum, item) => sum + item.count, 0);

  if (query.isPending) {
    return <Skeleton className="h-14 w-full rounded-3xl" />;
  }

  if (items.length === 0) {
    const failed = query.isError;

    return (
      <section
        aria-label={t("title")}
        className="flex h-14 items-center gap-2 rounded-3xl border border-border/70 bg-card px-5 text-sm text-muted-foreground shadow-sm"
      >
        {failed ? (
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
        ) : (
          <CheckCircle2
            className="size-4 shrink-0 text-success"
            aria-hidden="true"
          />
        )}
        {failed ? t("unavailable") : t("allClear")}
      </section>
    );
  }

  return (
    <section
      aria-label={t("title")}
      className="rounded-3xl border border-amber-500/40 bg-amber-500/10 shadow-sm"
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
        className="flex h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-3xl px-5 text-left"
      >
        <span className="flex min-w-0 items-center gap-2 text-lg font-semibold">
          <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
          <span className="truncate">{t("summary", { count: total })}</span>
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 transition-transform",
            expanded && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>
      {expanded ? (
        <ul className="divide-y divide-amber-500/25 px-5 pb-3">
          {items.map((item) => (
            <li key={item.kind}>
              <Link
                href={ATTENTION_LINKS[item.kind]}
                className="flex min-h-11 cursor-pointer items-center justify-between gap-3 py-2 text-sm transition-colors hover:text-primary"
              >
                <span className="min-w-0">
                  <span className="font-medium">
                    {t(`kinds.${item.kind}`, { count: item.count })}
                  </span>
                  {item.samples && item.samples.length > 0 ? (
                    <span className="block truncate text-xs text-muted-foreground">
                      {item.samples.slice(0, 3).join(" · ")}
                    </span>
                  ) : null}
                </span>
                <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
