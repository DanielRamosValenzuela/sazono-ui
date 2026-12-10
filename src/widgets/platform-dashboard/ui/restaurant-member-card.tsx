"use client";

import { useRef, useState, type ReactNode } from "react";
import { KeyRound, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import { formatAppDateTime } from "@/shared/lib/format";
import { resolvePlatformRole } from "@/shared/lib/platform-role";
import type {
  RestaurantBranchSummary,
  RestaurantStaffMember,
} from "@/shared/types/analytics";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { memberAccessBlockers } from "../lib/access-blockers";
import { mailtoUrl } from "../lib/lead-contact";
import { canResetStaffAccess } from "../lib/staff-access-reset";
import { StaffAccessResetDialog } from "./lazy-staff-access-reset-dialog";

const RESET_REQUESTS_HOURLY_MAX = 3;
const DATE_TIME = { dateStyle: "medium", timeStyle: "short" } as const;
const TIME = { timeStyle: "short" } as const;

type ChipProps = {
  variant: "warning" | "success" | "info" | "neutral";
  children: ReactNode;
};

function Chip({ variant, children }: ChipProps) {
  return (
    <Badge
      variant={variant}
      className="h-auto min-h-5 py-0.5 text-left whitespace-normal"
    >
      {children}
    </Badge>
  );
}

type RestaurantMemberCardProps = {
  restaurantId: string;
  member: RestaurantStaffMember;
  branches: RestaurantBranchSummary[];
};

export function RestaurantMemberCard({
  restaurantId,
  member,
  branches,
}: RestaurantMemberCardProps) {
  const t = useTranslations("RestaurantDetail");
  const tRoles = useTranslations("Shared.roles");
  const tStaffStatus = useTranslations("Shared.staffStatus");
  const locale = useLocale();
  const resetTriggerRef = useRef<HTMLButtonElement>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const isPlatformOwner = useAdminSessionStore(
    (state) => resolvePlatformRole(state.user) === "OWNER"
  );
  const canReset = canResetStaffAccess(isPlatformOwner, member);
  const mail = mailtoUrl(member.email);
  const dateTime = (value: string) => formatAppDateTime(value, locale, DATE_TIME);
  const time = (value: string) => formatAppDateTime(value, locale, TIME);
  const blockers = memberAccessBlockers(member, branches);
  const loginLockedMinutes = Math.ceil((member.emailLoginLockedSeconds ?? 0) / 60);
  const resetRequests = member.resetRequestsLastHour ?? 0;
  const reset = member.lastResetEmail;
  const pushDevices = member.pushDevices;
  const platformLabel = (platform: string) =>
    t.has(`access.platform.${platform}`)
      ? t(`access.platform.${platform}`)
      : platform;

  let lastActive: string | null = null;

  if (member.lastActiveAt) {
    lastActive = t("access.lastActive", { date: dateTime(member.lastActiveAt) });
  } else if (member.lastActiveAt === null) {
    lastActive =
      member.status === "INVITED"
        ? t("access.notActivated")
        : t("access.noRecentLogin");
  }

  return (
    <li className="rounded-2xl border border-border/70 bg-background/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground uppercase">
            {member.firstName.charAt(0)}
            {member.lastName.charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium">
              {member.firstName} {member.lastName}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {member.email && mail ? (
                <a
                  href={mail}
                  aria-label={t("access.emailAria", { email: member.email })}
                  className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {member.email}
                </a>
              ) : member.email ? (
                member.email
              ) : (
                t("hiddenEmail")
              )}
            </p>
          </div>
        </div>
        <Badge variant={member.status === "ACTIVE" ? "success" : "neutral"}>
          {tStaffStatus(member.status)}
        </Badge>
      </div>

      {member.branchRoles.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {member.branchRoles.map((branchRole) => (
            <Badge
              key={`${member.staffUserId}-${branchRole.branchId}-${branchRole.role}`}
              variant="secondary"
            >
              {branchRole.branchName} · {tRoles(branchRole.role)}
            </Badge>
          ))}
        </div>
      ) : null}

      {blockers.length > 0 ? (
        <InlineAlert tone="warning" className="mt-3 px-3 py-2 text-xs">
          <p className="font-medium">{t("access.blockedTitle")}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {blockers.map((blocker) => (
              <li key={blocker}>{t(`access.blockers.${blocker}`)}</li>
            ))}
          </ul>
        </InlineAlert>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        {member.isRestaurantOwner ? (
          <Chip variant="info">
            <Star aria-hidden="true" />
            {t("access.owner")}
          </Chip>
        ) : null}
        {member.pinLockedUntil ? (
          <Chip variant="warning">
            {t("access.pinLocked", { time: time(member.pinLockedUntil) })}
          </Chip>
        ) : null}
        {member.approvalPinLockedUntil ? (
          <Chip variant="warning">
            {t("access.approvalPinLocked", {
              time: time(member.approvalPinLockedUntil),
            })}
          </Chip>
        ) : null}
        {loginLockedMinutes > 0 ? (
          <Chip variant="warning">
            {t("access.loginLocked", { minutes: loginLockedMinutes })}
          </Chip>
        ) : null}
        {member.hasPin === false && member.status === "ACTIVE" ? (
          <Chip variant="neutral">{t("access.noPin")}</Chip>
        ) : null}
        {resetRequests >= RESET_REQUESTS_HOURLY_MAX ? (
          <Chip variant="warning">{t("access.resetLimit")}</Chip>
        ) : null}
        {pushDevices ? (
          pushDevices.length > 0 ? (
            <Chip variant="success">
              {t("access.pushActive", { count: pushDevices.length })}
            </Chip>
          ) : (
            <Chip variant="neutral">{t("access.pushNone")}</Chip>
          )
        ) : null}
      </div>

      <div className="mt-3 space-y-1 text-xs text-muted-foreground">
        {lastActive ? <p>{lastActive}</p> : null}
        {reset ? (
          <p className={reset.status === "FAILED" ? "text-destructive" : undefined}>
            {reset.status === "SENT"
              ? t("access.resetSent", {
                  date: dateTime(reset.sentAt ?? reset.createdAt),
                })
              : reset.status === "PENDING"
                ? t("access.resetPending", { date: dateTime(reset.createdAt) })
                : t("access.resetFailed", { attempts: reset.attempts })}
          </p>
        ) : null}
        {resetRequests > 0 ? (
          <p>
            {t("access.resetRequests", {
              count: resetRequests,
              max: RESET_REQUESTS_HOURLY_MAX,
            })}
          </p>
        ) : null}
        {pushDevices && pushDevices.length > 0 ? (
          <ul>
            {pushDevices.map((device) => (
              <li key={`${device.platform}-${device.lastSeenAt}`}>
                {t("access.pushDevice", {
                  platform: platformLabel(device.platform),
                  date: dateTime(device.lastSeenAt),
                })}
                {device.soundEnabled ? "" : ` · ${t("access.pushMuted")}`}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {canReset ? (
        <div className="mt-3 border-t border-border/60 pt-3">
          <Button
            ref={resetTriggerRef}
            type="button"
            variant="outline"
            size="sm"
            aria-label={t("accessReset.triggerAria", {
              name: `${member.firstName} ${member.lastName}`,
            })}
            onClick={() => setResetOpen(true)}
          >
            <KeyRound aria-hidden="true" />
            {t("accessReset.trigger")}
          </Button>
        </div>
      ) : null}
      {canReset && resetOpen ? (
        <StaffAccessResetDialog
          restaurantId={restaurantId}
          member={member}
          onClose={() => {
            setResetOpen(false);
            resetTriggerRef.current?.focus();
          }}
        />
      ) : null}
    </li>
  );
}
