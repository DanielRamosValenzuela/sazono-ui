"use client";

import { useMemo, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { adminApi } from "@/shared/api/admin-api";
import { auditLogsApi } from "@/shared/api/audit-logs-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import {
  getBranchAccessList,
  hasBranchPermission,
} from "@/shared/lib/branch-access";
import { formatAppDateTime } from "@/shared/lib/format";
import type {
  AuditLogActorKind,
  AuditLogBill,
  AuditLogEntry,
} from "@/shared/types/audit-logs";
import { EmptyState } from "@/shared/ui/empty-state";
import {
  FieldGroup,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { SectionCard } from "@/widgets/admin-printing/ui/printing-shared";
import { dayBoundIso } from "./day-bounds";
import { InlineAlert } from "@/shared/ui/inline-alert";

const PAGE_SIZE = 30;

type Filters = {
  action: string;
  source: "" | AuditLogActorKind;
  actor: string;
  from: string;
  to: string;
};

const EMPTY_FILTERS: Filters = {
  action: "",
  source: "",
  actor: "",
  from: "",
  to: "",
};

const SOURCES: AuditLogActorKind[] = ["STAFF", "PLATFORM", "SYSTEM"];

function billContext(
  bill: AuditLogBill | null | undefined,
  t: ReturnType<typeof useTranslations>,
) {
  if (!bill) {
    return null;
  }
  const parts: string[] = [];
  if (typeof bill.number === "number") {
    parts.push(t("billInfo", { number: bill.number }));
  }
  const place = bill.isCounter
    ? typeof bill.ticketNumber === "number"
      ? t("counterTicket", { number: bill.ticketNumber })
      : null
    : bill.tableName;
  if (place) {
    parts.push(place);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

function JsonBlock({ label, value }: { label: string; value: unknown }) {
  if (value === null || value === undefined) {
    return null;
  }

  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <pre className="mt-1 max-h-60 overflow-auto rounded-xl bg-muted/60 p-3 text-xs leading-5 break-words whitespace-pre-wrap">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}

export function ActivityRow({
  entry,
  actionLabel,
}: {
  entry: AuditLogEntry;
  actionLabel: string;
}) {
  const t = useTranslations("AdminActivity");
  const locale = useLocale();
  const kind: AuditLogActorKind =
    entry.actorKind ?? (entry.actorName ? "STAFF" : "SYSTEM");
  const actorText =
    kind === "PLATFORM"
      ? entry.actorName
        ? t("actorPlatformNamed", { name: entry.actorName })
        : t("actorPlatform")
      : kind === "STAFF"
        ? (entry.actorName ?? t("actorUnknown"))
        : t("system");
  const billText = billContext(entry.bill, t);
  const hasDetail =
    entry.before !== null ||
    entry.after !== null ||
    Boolean(entry.entityId);

  return (
    <li className="rounded-2xl border border-border/70 p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <p className="min-w-0 font-medium">{actionLabel}</p>
        <time
          dateTime={entry.createdAt}
          className="text-xs tabular-nums text-muted-foreground"
        >
          {formatAppDateTime(entry.createdAt, locale, {
            dateStyle: "short",
            timeStyle: "medium",
          })}
        </time>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>{actorText}</span>
        {entry.actorRole ? (
          <Badge variant="secondary">{t(`roles.${entry.actorRole}`)}</Badge>
        ) : null}
      </div>
      {billText ? (
        <p className="mt-1 text-sm text-muted-foreground">{billText}</p>
      ) : null}
      {entry.reason ? (
        <p className="mt-2 text-sm break-words">
          {t("reason", { reason: entry.reason })}
        </p>
      ) : null}
      {hasDetail ? (
        <details className="mt-2">
          <summary className="flex min-h-11 w-fit cursor-pointer items-center text-xs font-medium text-primary">
            {t("details")}
          </summary>
          <div className="space-y-3 pb-1">
            <p className="font-mono text-xs break-all text-muted-foreground">
              {t("entity", { type: entry.entityType, id: entry.entityId })}
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              <JsonBlock label={t("before")} value={entry.before} />
              <JsonBlock label={t("after")} value={entry.after} />
            </div>
          </div>
        </details>
      ) : null}
    </li>
  );
}

export function ActivityLogPanel() {
  const t = useTranslations("AdminActivity");
  const locale = useLocale();
  const session = useAdminSession();
  const token = session.accessToken;
  const [selected, setSelected] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);

  const branches =
    session.user?.profileType === "staff"
      ? getBranchAccessList(session.user).filter((entry) =>
          hasBranchPermission(entry, ["ADMIN"]),
        )
      : [];
  const branch =
    branches.find((entry) => entry.branchId === selected) ?? branches[0];
  const branchId = branch?.branchId ?? "";
  const rangeInvalid = Boolean(
    filters.from && filters.to && filters.from > filters.to,
  );
  const hasFilters = Object.values(filters).some(Boolean);

  const staffQuery = useQuery({
    queryKey: ["admin-staff", "list"],
    enabled: Boolean(token && branchId),
    queryFn: () => adminApi.listStaff(token!),
    staleTime: 60_000,
  });

  const logsQuery = useInfiniteQuery({
    queryKey: ["audit-logs", branchId, filters],
    enabled: Boolean(token && branchId) && !rangeInvalid,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      auditLogsApi.list(token!, branchId, {
        action: filters.action || undefined,
        actorStaffUserId: filters.actor || undefined,
        source: filters.source || undefined,
        from: filters.from ? dayBoundIso(filters.from, false) : undefined,
        to: filters.to ? dayBoundIso(filters.to, true) : undefined,
        cursor: pageParam,
        limit: PAGE_SIZE,
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const actionLabel = (action: string) =>
    t.has(`actions.${action}`) ? t(`actions.${action}`) : action;

  const actionOptions = useMemo(
    () =>
      Object.entries(t.raw("actions") as Record<string, string>)
        .map(([action, label]) => ({ action, label }))
        .sort((left, right) => left.label.localeCompare(right.label, locale)),
    [t, locale],
  );
  const staff = useMemo(
    () =>
      [...(staffQuery.data ?? [])].sort((left, right) =>
        `${left.firstName} ${left.lastName}`.localeCompare(
          `${right.firstName} ${right.lastName}`,
        ),
      ),
    [staffQuery.data],
  );
  const entries = logsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  const update = (patch: Partial<Filters>) =>
    setFilters((current) => ({ ...current, ...patch }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {t("pageTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t("pageDescription")}
        </p>
        {session.isRestaurantOwner ? null : (
          <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
            {t("scopeNote")}
          </p>
        )}
      </header>

      {!branch ? (
        <p className="text-sm text-muted-foreground">{t("noBranch")}</p>
      ) : (
        <>
          {branches.length > 1 ? (
            <div className="w-full sm:w-64">
              <label htmlFor="activity-branch" className="sr-only">
                {t("branch")}
              </label>
              <SelectInput
                id="activity-branch"
                value={branch.branchId}
                onChange={(event) => {
                  setSelected(event.target.value);
                  setFilters(EMPTY_FILTERS);
                }}
              >
                {branches.map((entry) => (
                  <option key={entry.branchId} value={entry.branchId}>
                    {entry.branchName}
                  </option>
                ))}
              </SelectInput>
            </div>
          ) : null}

          <SectionCard title={t("filtersTitle")}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <FieldGroup>
                <FieldLabel htmlFor="activity-action">
                  {t("filterAction")}
                </FieldLabel>
                <SelectInput
                  id="activity-action"
                  value={filters.action}
                  onChange={(event) => update({ action: event.target.value })}
                >
                  <option value="">{t("allActions")}</option>
                  {actionOptions.map((option) => (
                    <option key={option.action} value={option.action}>
                      {option.label}
                    </option>
                  ))}
                </SelectInput>
              </FieldGroup>
              <FieldGroup>
                <FieldLabel htmlFor="activity-source">
                  {t("filterSource")}
                </FieldLabel>
                <SelectInput
                  id="activity-source"
                  value={filters.source}
                  onChange={(event) =>
                    update({
                      source: event.target.value as Filters["source"],
                    })
                  }
                >
                  <option value="">{t("allSources")}</option>
                  {SOURCES.map((source) => (
                    <option key={source} value={source}>
                      {t(`sources.${source}`)}
                    </option>
                  ))}
                </SelectInput>
              </FieldGroup>
              <FieldGroup>
                <FieldLabel htmlFor="activity-actor">
                  {t("filterActor")}
                </FieldLabel>
                <SelectInput
                  id="activity-actor"
                  value={filters.actor}
                  onChange={(event) => update({ actor: event.target.value })}
                >
                  <option value="">{t("allActors")}</option>
                  {staff.map((member) => (
                    <option
                      key={member.staffUserId}
                      value={member.staffUserId}
                    >
                      {`${member.firstName} ${member.lastName}`.trim()}
                    </option>
                  ))}
                </SelectInput>
              </FieldGroup>
              <FieldGroup>
                <FieldLabel htmlFor="activity-from">
                  {t("filterFrom")}
                </FieldLabel>
                <TextInput
                  id="activity-from"
                  type="date"
                  value={filters.from}
                  max={filters.to || undefined}
                  onChange={(event) => update({ from: event.target.value })}
                />
              </FieldGroup>
              <FieldGroup>
                <FieldLabel htmlFor="activity-to">{t("filterTo")}</FieldLabel>
                <TextInput
                  id="activity-to"
                  type="date"
                  value={filters.to}
                  min={filters.from || undefined}
                  onChange={(event) => update({ to: event.target.value })}
                />
              </FieldGroup>
            </div>
            {hasFilters ? (
              <Button
                type="button"
                variant="ghost"
                className="h-11"
                onClick={() => setFilters(EMPTY_FILTERS)}
              >
                {t("clearFilters")}
              </Button>
            ) : null}
            {rangeInvalid ? (
              <p role="alert" className="text-sm text-destructive">
                {t("rangeInvalid")}
              </p>
            ) : null}
          </SectionCard>

          <section aria-live="polite" className="space-y-3">
            {logsQuery.isLoading && !rangeInvalid ? (
              <div className="grid gap-3">
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
              </div>
            ) : logsQuery.isError ? (
              <InlineAlert
                role="alert"
                tone="danger"
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 text-sm"
              >
                <span>
                  {apiErrorMessage(logsQuery.error, t("listError"))}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={() => logsQuery.refetch()}
                >
                  {t("retry")}
                </Button>
              </InlineAlert>
            ) : !rangeInvalid && entries.length === 0 ? (
              <EmptyState icon={<ScrollText />} description={t("empty")} />
            ) : (
              <>
                <ul className="grid gap-3">
                  {entries.map((entry) => (
                    <ActivityRow
                      key={entry.auditLogId}
                      entry={entry}
                      actionLabel={actionLabel(entry.action)}
                    />
                  ))}
                </ul>
                {logsQuery.hasNextPage ? (
                  <div className="flex justify-center">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 px-6"
                      disabled={logsQuery.isFetchingNextPage}
                      onClick={() => logsQuery.fetchNextPage()}
                    >
                      {logsQuery.isFetchingNextPage ? (
                        <Spinner />
                      ) : null}
                      {logsQuery.isFetchingNextPage
                        ? t("loadingMore")
                        : t("loadMore")}
                    </Button>
                  </div>
                ) : entries.length > 0 ? (
                  <p className="text-center text-xs text-muted-foreground">
                    {t("endOfList")}
                  </p>
                ) : null}
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
