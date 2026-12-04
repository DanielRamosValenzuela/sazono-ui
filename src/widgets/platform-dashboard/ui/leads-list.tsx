"use client";

import { useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { leadsApi } from "@/shared/api/leads-api";
import type { StatusTone } from "@/shared/lib/status-tone";
import type { Lead, LeadIntent, LeadStatus } from "@/shared/types/leads";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { EmptyState } from "@/shared/ui/empty-state";
import { SelectInput } from "@/shared/ui/form-controls";
import { TabBar } from "@/shared/ui/tab-bar";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { formatAppDateTime } from "@/shared/lib/format";

const PAGE_SIZE = 20;

type LeadFilter = "ALL" | LeadStatus;

const STATUSES: LeadStatus[] = ["NEW", "CONTACTED", "CLOSED"];

const STATUS_VARIANT: Record<LeadStatus, StatusTone> = {
  NEW: "warning",
  CONTACTED: "info",
  CLOSED: "neutral",
};

type Translate = ReturnType<typeof useTranslations<"AdminLeads">>;

const INTENT_LABEL_KEY: Record<LeadIntent, "intentDemo" | "intentInquiry"> = {
  DEMO_REQUEST: "intentDemo",
  GENERAL_INQUIRY: "intentInquiry",
};

const STATUS_LABEL_KEY: Record<
  LeadStatus,
  "statusNew" | "statusContacted" | "statusClosed"
> = {
  NEW: "statusNew",
  CONTACTED: "statusContacted",
  CLOSED: "statusClosed",
};

export function LeadsList() {
  const t = useTranslations("AdminLeads");
  const locale = useLocale();
  const session = useAdminSession();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<LeadFilter>("ALL");
  const [offset, setOffset] = useState(0);
  const enabled = session.isClientReady && Boolean(session.accessToken);
  const status = filter === "ALL" ? undefined : filter;

  const leadsQuery = useQuery({
    queryKey: ["admin", "leads", "list", filter, offset],
    enabled,
    retry: false,
    placeholderData: keepPreviousData,
    queryFn: () =>
      leadsApi.list(session.accessToken!, {
        status,
        limit: PAGE_SIZE,
        offset,
      }),
  });

  const summaryQuery = useQuery({
    queryKey: ["admin", "leads", "summary"],
    enabled,
    retry: false,
    queryFn: () => leadsApi.summary(session.accessToken!),
  });

  const statusMutation = useMutation({
    mutationFn: ({ leadId, next }: { leadId: string; next: LeadStatus }) =>
      leadsApi.updateStatus(session.accessToken!, leadId, next),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "leads"] });
      toast.success(t("statusUpdateSuccess"));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("statusUpdateError")));
    },
  });

  const page = leadsQuery.data;
  const leads = page?.items ?? [];
  const total = page?.total ?? 0;
  const summary = summaryQuery.data;
  const lastOffset = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1) * PAGE_SIZE;

  if (page && offset > lastOffset && !leadsQuery.isPlaceholderData) {
    setOffset(lastOffset);
  }

  const countLabel = (label: string, count: number | undefined) =>
    count === undefined ? label : `${label} (${count})`;

  const changeFilter = (next: LeadFilter) => {
    setFilter(next);
    setOffset(0);
  };

  const changeStatus = (lead: Lead, next: LeadStatus) => {
    if (next !== lead.status) {
      statusMutation.mutate({ leadId: lead.leadId, next });
    }
  };

  const isUpdating = (lead: Lead) =>
    statusMutation.isPending &&
    statusMutation.variables?.leadId === lead.leadId;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {t("pageTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t("pageDescription")}
        </p>
      </div>

      <TabBar
        label={t("filterLabel")}
        idPrefix="leads-filter"
        value={filter}
        onChange={changeFilter}
        tabs={[
          { id: "ALL", label: countLabel(t("filterAll"), summary?.total) },
          ...STATUSES.map((entry) => ({
            id: entry,
            label: countLabel(t(STATUS_LABEL_KEY[entry]), summary?.[entry]),
          })),
        ]}
      />

      {leadsQuery.isLoading ? (
        <Skeleton className="h-96 w-full rounded-3xl" />
      ) : leadsQuery.isError && !page ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-3xl border border-border/70 bg-card px-6 py-14 text-center shadow-sm"
        >
          <p className="font-medium">{t("loadError")}</p>
          <Button variant="outline" onClick={() => leadsQuery.refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : leads.length === 0 ? (
        <EmptyState
          description={filter === "ALL" ? t("empty") : t("emptyFiltered")}
          className="px-4 py-10"
        />
      ) : (
        <div
          className={
            leadsQuery.isPlaceholderData
              ? "space-y-4 opacity-60 transition-opacity"
              : "space-y-4"
          }
        >
          <div
            role="region"
            tabIndex={0}
            aria-label={t("pageTitle")}
            className="hidden overflow-x-auto rounded-3xl border border-border/70 bg-card shadow-sm md:block"
          >
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/70 text-left text-xs font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  <th className="px-4 py-3">{t("columnName")}</th>
                  <th className="px-4 py-3">{t("columnEmail")}</th>
                  <th className="px-4 py-3">{t("columnBusiness")}</th>
                  <th className="px-4 py-3">{t("columnIntent")}</th>
                  <th className="px-4 py-3">{t("columnDate")}</th>
                  <th className="px-4 py-3">{t("columnStatus")}</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <LeadRow
                    key={lead.leadId}
                    lead={lead}
                    locale={locale}
                    t={t}
                    isUpdating={isUpdating(lead)}
                    onStatusChange={changeStatus}
                  />
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid grid-cols-1 gap-3 md:hidden">
            {leads.map((lead) => (
              <LeadCard
                key={lead.leadId}
                lead={lead}
                locale={locale}
                t={t}
                isUpdating={isUpdating(lead)}
                onStatusChange={changeStatus}
              />
            ))}
          </ul>

          <nav
            aria-label={t("paginationLabel")}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {t("paginationRange", {
                from: offset + 1,
                to: offset + leads.length,
                total,
              })}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              >
                <ChevronLeft />
                {t("previous")}
              </Button>
              <Button
                variant="outline"
                className="min-h-11"
                disabled={offset + PAGE_SIZE >= total}
                onClick={() => setOffset(offset + PAGE_SIZE)}
              >
                {t("next")}
                <ChevronRight />
              </Button>
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}

type LeadItemProps = {
  lead: Lead;
  locale: string;
  t: Translate;
  isUpdating: boolean;
  onStatusChange: (lead: Lead, next: LeadStatus) => void;
};

function formatCreatedAt(createdAt: string, locale: string) {
  return formatAppDateTime(createdAt, locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function StatusSelect({
  lead,
  t,
  isUpdating,
  onStatusChange,
  className,
}: Pick<LeadItemProps, "lead" | "t" | "isUpdating" | "onStatusChange"> & {
  className?: string;
}) {
  return (
    <SelectInput
      aria-label={t("changeStatusFor", { name: lead.name })}
      value={lead.status}
      disabled={isUpdating}
      aria-busy={isUpdating}
      className={className}
      onChange={(event) =>
        onStatusChange(lead, event.target.value as LeadStatus)
      }
    >
      {STATUSES.map((entry) => (
        <option key={entry} value={entry}>
          {t(STATUS_LABEL_KEY[entry])}
        </option>
      ))}
    </SelectInput>
  );
}

function LeadContact({ lead }: { lead: Lead }) {
  return (
    <>
      <a
        href={`mailto:${lead.email}`}
        className="flex items-center break-all underline-offset-4 hover:underline pointer-coarse:min-h-11"
      >
        {lead.email}
      </a>
      {lead.phone ? (
        <a
          href={`tel:${lead.phone}`}
          className="flex items-center text-xs underline-offset-4 hover:underline pointer-coarse:min-h-11"
        >
          {lead.phone}
        </a>
      ) : null}
    </>
  );
}

function LeadCard({
  lead,
  locale,
  t,
  isUpdating,
  onStatusChange,
}: LeadItemProps) {
  return (
    <li className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 font-medium break-words">{lead.name}</span>
        <Badge variant={STATUS_VARIANT[lead.status]} className="shrink-0">
          {t(STATUS_LABEL_KEY[lead.status])}
        </Badge>
      </div>
      <div className="mt-1 text-sm text-muted-foreground">
        <LeadContact lead={lead} />
      </div>
      {lead.businessName ? (
        <p className="mt-1 text-sm break-words text-muted-foreground">
          {lead.businessName}
        </p>
      ) : null}
      {lead.message ? (
        <p className="mt-2 line-clamp-3 text-sm break-words text-muted-foreground">
          {lead.message}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <Badge variant="outline">{t(INTENT_LABEL_KEY[lead.intent])}</Badge>
        <span>{formatCreatedAt(lead.createdAt, locale)}</span>
      </div>
      <StatusSelect
        lead={lead}
        t={t}
        isUpdating={isUpdating}
        onStatusChange={onStatusChange}
        className="mt-3"
      />
    </li>
  );
}

function LeadRow({
  lead,
  locale,
  t,
  isUpdating,
  onStatusChange,
}: LeadItemProps) {
  return (
    <tr className="border-b border-border/50 align-top last:border-0">
      <td className="px-4 py-3.5">
        <span className="font-medium">{lead.name}</span>
        {lead.message ? (
          <p
            title={lead.message}
            className="mt-1 line-clamp-2 max-w-xs text-xs text-muted-foreground"
          >
            {lead.message}
          </p>
        ) : null}
      </td>
      <td className="px-4 py-3.5 text-muted-foreground">
        <LeadContact lead={lead} />
      </td>
      <td className="px-4 py-3.5 text-muted-foreground">
        {lead.businessName ?? "—"}
      </td>
      <td className="px-4 py-3.5">
        <Badge variant="outline">{t(INTENT_LABEL_KEY[lead.intent])}</Badge>
      </td>
      <td className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
        {formatCreatedAt(lead.createdAt, locale)}
      </td>
      <td className="px-4 py-3.5">
        <StatusSelect
          lead={lead}
          t={t}
          isUpdating={isUpdating}
          onStatusChange={onStatusChange}
          className="min-w-36"
        />
      </td>
    </tr>
  );
}
