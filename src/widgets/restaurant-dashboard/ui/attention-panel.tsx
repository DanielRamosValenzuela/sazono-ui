"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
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
    queryKey: ["admin", "branch-attention", token, branchId],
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

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={t("title")}
      className="rounded-3xl border border-amber-500/40 bg-amber-500/10 p-5 shadow-sm"
    >
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
        {t("title")}
      </h2>
      <ul className="mt-3 divide-y divide-amber-500/25">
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
    </section>
  );
}
