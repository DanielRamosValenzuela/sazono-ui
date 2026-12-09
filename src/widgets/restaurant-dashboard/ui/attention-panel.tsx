"use client";

import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useBranchAttention } from "@/features/branch-attention/model/use-branch-attention";
import {
  ATTENTION_PANEL_ID,
  OPEN_ATTENTION_EVENT,
} from "@/features/branch-attention/model/attention-panel-target";
import type { AttentionKind } from "@/shared/types/analytics";
import { Link } from "@/i18n/navigation";
import { Card } from "@/components/ui/card";

const REFETCH_MS = 60_000;

const ATTENTION_LINKS: Record<AttentionKind, string> = {
  TAX_DOCUMENTS_FAILED: "/admin/invoicing",
  PRINTERS_OFFLINE: "/admin/impresion",
  TERMINAL_CHARGES_UNKNOWN: "/admin/terminales",
  PAYMENT_ACCOUNT_ERROR: "/admin/payments",
  STALE_TABLES: "/staff",
  UNAVAILABLE_MENU_ITEMS: "/staff/menu",
};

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
  const { query, items, total } = useBranchAttention({
    token,
    branchId,
    enabled,
    refetchInterval: REFETCH_MS,
  });

  const [expanded, setExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reveal = () => {
      setExpanded(true);
      containerRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    };

    if (window.location.hash === `#${ATTENTION_PANEL_ID}`) {
      reveal();
    }
    window.addEventListener(OPEN_ATTENTION_EVENT, reveal);
    return () => window.removeEventListener(OPEN_ATTENTION_EVENT, reveal);
  }, []);

  let content: ReactNode;

  if (query.isPending) {
    content = <Skeleton className="h-14 w-full rounded-3xl" />;
  } else if (items.length === 0) {
    const failed = query.isError;

    content = (
      <Card
        aria-label={t("title")}
        variant="plain"
        as="section"
        className="flex h-14 items-center gap-2 px-5 text-sm text-muted-foreground"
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
      </Card>
    );
  } else {
    content = (
      <section
        aria-label={t("title")}
        className="rounded-3xl border border-warning/40 bg-warning/10 shadow-sm"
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
          <ul className="divide-y divide-warning/25 px-5 pb-3">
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
                  <ChevronRight
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    );
  }

  return (
    <div
      ref={containerRef}
      id={ATTENTION_PANEL_ID}
      data-tour="overview-attention"
      className="scroll-mt-24"
    >
      {content}
    </div>
  );
}
