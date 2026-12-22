"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { formatAppDateTime, formatMoney } from "@/shared/lib/format";
import type {
  TipAgreement,
  TipBucket,
  TipPaymentDetail,
} from "@/shared/types/tips";
import { SelectInput } from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";

export function useTipDates() {
  const locale = useLocale();

  return {
    day: (value: string) =>
      formatAppDateTime(value, locale, { dateStyle: "medium" }),
    moment: (value: string) =>
      formatAppDateTime(value, locale, {
        dateStyle: "short",
        timeStyle: "short",
      }),
    dateKey: (key: string) =>
      new Intl.DateTimeFormat(locale, {
        timeZone: "UTC",
        dateStyle: "medium",
      }).format(new Date(`${key}T00:00:00Z`)),
  };
}

export function BranchPicker({
  branches,
  value,
  onChange,
}: {
  branches: { branchId: string; branchName: string }[];
  value: string;
  onChange: (branchId: string) => void;
}) {
  const t = useTranslations("Tips");

  if (branches.length < 2) {
    return null;
  }

  return (
    <div className="w-full sm:w-64">
      <label htmlFor="tips-branch" className="sr-only">
        {t("branch")}
      </label>
      <SelectInput
        id="tips-branch"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {branches.map((branch) => (
          <option key={branch.branchId} value={branch.branchId}>
            {branch.branchName}
          </option>
        ))}
      </SelectInput>
    </div>
  );
}

export function TipSection({
  title,
  description,
  action,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-3xl border border-border/70 bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 font-heading text-lg font-semibold">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function BucketSummary({
  bucket,
  currency,
}: {
  bucket: TipBucket;
  currency: string;
}) {
  const t = useTranslations("Tips");
  const dates = useTipDates();

  return (
    <div className="space-y-1">
      <p className="text-2xl font-semibold tabular-nums">
        {formatMoney(bucket.amount, currency)}
      </p>
      <p className="text-xs text-muted-foreground">
        {t("paymentCount", { count: bucket.payments })}
      </p>
      {bucket.dueDate ? (
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant={bucket.overdue ? "destructive" : "outline"}>
            {bucket.overdue ? t("overdue") : t("onTime")}
          </Badge>
          {t("dueDate", { date: dates.dateKey(bucket.dueDate) })}
          {bucket.oldestNonCashAt ? (
            <span>
              {t("oldestNonCash", {
                date: dates.day(bucket.oldestNonCashAt),
              })}
            </span>
          ) : null}
        </p>
      ) : null}
      {Number(bucket.refundedAfterDelivery) < 0 ? (
        <InlineAlert tone="warning" className="mt-2 rounded-xl p-3 text-xs">
          {t("refundedAfterDelivery", {
            amount: formatMoney(
              Math.abs(Number(bucket.refundedAfterDelivery)),
              currency,
            ),
          })}
        </InlineAlert>
      ) : null}
    </div>
  );
}

type ExtraColumn<T> = { label: string; value: (payment: T) => string };

export function PaymentTable<T extends TipPaymentDetail>({
  payments,
  currency,
  lead,
  extra,
}: {
  payments: T[];
  currency: string;
  lead?: ExtraColumn<T>;
  extra: ExtraColumn<T>[];
}) {
  const t = useTranslations("Tips");
  const tMethods = useTranslations("Reports.methods");
  const dates = useTipDates();
  const columns: ExtraColumn<T>[] = [
    { label: t("colTotalPaid"), value: (payment) => payment.totalPaid },
    { label: t("colConsumption"), value: (payment) => payment.consumption },
    { label: t("colTip"), value: (payment) => payment.tip },
    ...extra,
  ];

  return (
    <div
      role="region"
      aria-label={t("paymentsTable")}
      tabIndex={0}
      className="overflow-x-auto rounded-xl border border-border/70"
    >
      <table className="w-full text-sm whitespace-nowrap">
        <thead className="bg-muted/50 text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 text-left font-medium">
              {t("colDate")}
            </th>
            {lead ? (
              <th scope="col" className="px-3 py-2 text-right font-medium">
                {lead.label}
              </th>
            ) : null}
            <th scope="col" className="px-3 py-2 text-left font-medium">
              {t("colMethod")}
            </th>
            {columns.map((column) => (
              <th
                key={column.label}
                scope="col"
                className="px-3 py-2 text-right font-medium"
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={payment.paymentId} className="border-t border-border/70">
              <td className="px-3 py-2">
                {payment.paidAt ? dates.moment(payment.paidAt) : "-"}
              </td>
              {lead ? (
                <td className="px-3 py-2 text-right font-semibold tabular-nums">
                  {formatMoney(lead.value(payment), currency)}
                </td>
              ) : null}
              <td className="px-3 py-2">
                {payment.method && tMethods.has(payment.method)
                  ? tMethods(payment.method)
                  : t("unknownMethod")}
              </td>
              {columns.map((column) => (
                <td
                  key={column.label}
                  className="px-3 py-2 text-right tabular-nums"
                >
                  {formatMoney(column.value(payment), currency)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AgreementTerms({ agreement }: { agreement: TipAgreement }) {
  const t = useTranslations("Tips");
  const dates = useTipDates();

  return (
    <div className="space-y-3 text-sm">
      <dl className="grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">{t("scopeLabel")}</dt>
          <dd className="font-medium">{t(`scope.${agreement.scope}`)}</dd>
          <dd className="mt-1 text-xs leading-5 text-muted-foreground">
            {t(`scopeHelp.${agreement.scope}`)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{t("splitLabel")}</dt>
          <dd className="font-medium">{t(`split.${agreement.splitMethod}`)}</dd>
          <dd className="mt-1 text-xs leading-5 text-muted-foreground">
            {t(`splitHelp.${agreement.splitMethod}`)}
          </dd>
        </div>
      </dl>
      <ul className="divide-y divide-border/70 rounded-xl border border-border/70">
        {agreement.members.map((member) => (
          <li
            key={member.staffUserId}
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
          >
            <span className="min-w-0 break-words">
              {member.name ?? t("noName")}
              {member.percent ? (
                <span className="ml-2 text-muted-foreground tabular-nums">
                  {Number(member.percent)} %
                </span>
              ) : null}
            </span>
            {member.acceptedAt ? (
              <Badge variant="success">
                {t("acceptedOn", { date: dates.moment(member.acceptedAt) })}
              </Badge>
            ) : (
              <Badge variant="warning">
                {agreement.status === "ENDED"
                  ? t("didNotAccept")
                  : t("notAccepted")}
              </Badge>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
