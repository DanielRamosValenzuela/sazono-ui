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
import type { AuditLogEntry } from "@/shared/types/audit-logs";
import { EmptyState } from "@/shared/ui/empty-state";
import {
  FieldGroup,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { SectionCard } from "@/widgets/admin-printing/ui/printing-shared";
import { dayBoundIso } from "./day-bounds";

const PAGE_SIZE = 30;

const KNOWN_ACTIONS = [
  "BILL_SPLIT_CANCELLED",
  "BILL_SPLIT_CANCELLED_BY_DINER",
  "BILL_SPLIT_CREATED_BY_DINER",
  "BILL_SPLIT_REPLACED_BY_DINER",
  "BRANCH_CASH_SETTINGS_CHANGED",
  "BRANCH_DISCOUNT_SETTINGS_CHANGED",
  "BRANCH_REFUND_SETTINGS_CHANGED",
  "BRANCH_TIP_SETTINGS_CHANGED",
  "CARD_TERMINAL_CREATED",
  "CARD_TERMINAL_DELETED",
  "CARD_TERMINAL_UPDATED",
  "CASH_MOVEMENT_CREATED",
  "CASH_SESSION_OPENED",
  "DISCOUNT_APPLIED",
  "DISCOUNT_APPROVED",
  "DISCOUNT_DENIED",
  "DISCOUNT_RECALCULATED",
  "DISCOUNT_SPLIT_CANCELLED",
  "DISCOUNT_VOIDED",
  "MENU_DELETED",
  "MENU_ITEM_AVAILABILITY_CHANGED",
  "MENU_PUBLISHED",
  "MODIFIER_OPTION_AVAILABILITY_CHANGED",
  "ORDER_AUTO_DELIVERED",
  "ORDER_CANCELLED",
  "PAYMENT_ACCOUNT_DISCONNECTED",
  "PAYMENT_ACCOUNT_PAUSED",
  "PAYMENT_ACCOUNT_RESUMED",
  "PAYMENT_CHARGE_AUTO_REFUNDED",
  "PAYMENT_CHARGE_ORPHANED",
  "PAYMENT_DISPUTED",
  "PIN_CHANGED",
  "PIN_SET",
  "PLATFORM_STATEMENTS_FINALIZED",
  "PLATFORM_STATEMENT_REISSUED",
  "PLATFORM_STATEMENT_STATUS_CHANGED",
  "PRINTER_CREATED",
  "PRINTER_DELETED",
  "PRINTER_OFFLINE",
  "PRINTER_UPDATED",
  "PRINT_DEVICE_DELETED",
  "PRINT_DEVICE_PAIRED",
  "PRINT_DEVICE_PAIRING_CREATED",
  "PRINT_DEVICE_REVOKED",
  "PRINT_DEVICE_UPDATED",
  "PRINT_JOB_REPRINTED",
  "PRINT_JOB_RETRIED",
  "PRINT_STATION_UPDATED",
  "PRINT_TEST_ENQUEUED",
  "REFUND_APPROVAL_FAILED",
  "REFUND_APPROVED",
  "REFUND_DENIED",
  "REFUND_EXTERNAL_BOUND",
  "REFUND_EXTERNAL_SKIPPED",
  "REFUND_SUCCEEDED",
  "STAFF_CREATED",
  "STAFF_IDENTITY_LINKED",
  "STAFF_PASSWORD_RESET",
  "STAFF_PIN_RESET",
  "STAFF_ROLES_CHANGED",
  "STAFF_STATUS_CHANGED",
  "STAFF_UPDATED",
  "STATION_TICKET_CANCELLED",
  "STATION_TICKET_REPORTED",
  "STATION_TICKET_RETURNED",
  "TABLE_DELETED",
  "TABLE_QR_ROTATED",
  "TABLE_SESSION_ABANDONED",
  "TABLE_SESSION_CLOSED",
  "TABLE_SESSION_REASSIGNED",
  "TABLE_UPDATED",
  "TAX_DOCUMENTS_RETRY_ALL",
  "TAX_DOCUMENT_ISSUED",
  "TAX_DOCUMENT_NEEDS_MANUAL_RETRY",
  "TAX_DOCUMENT_REISSUED",
  "TAX_DOCUMENT_REJECTED",
  "TAX_DOCUMENT_RETRY_REQUESTED",
  "TAX_PROVIDER_CONNECTED",
  "TAX_PROVIDER_DISCONNECTED",
  "TERMINAL_CHARGE_CANCELLED",
  "TERMINAL_CHARGE_RESOLVED_MANUALLY",
  "TERMINAL_RESOLVE_DENIED",
];

type Filters = { action: string; actor: string; from: string; to: string };

const EMPTY_FILTERS: Filters = { action: "", actor: "", from: "", to: "" };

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

function ActivityRow({
  entry,
  actionLabel,
}: {
  entry: AuditLogEntry;
  actionLabel: string;
}) {
  const t = useTranslations("AdminActivity");
  const locale = useLocale();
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
        <span>{entry.actorName ?? t("system")}</span>
        {entry.actorRole ? (
          <Badge variant="secondary">{t(`roles.${entry.actorRole}`)}</Badge>
        ) : null}
      </div>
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
      KNOWN_ACTIONS.map((action) => ({
        action,
        label: t.has(`actions.${action}`) ? t(`actions.${action}`) : action,
      })).sort((left, right) => left.label.localeCompare(right.label)),
    [t],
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
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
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
              </div>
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
