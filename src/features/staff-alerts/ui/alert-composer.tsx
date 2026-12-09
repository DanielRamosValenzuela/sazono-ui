"use client";

import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { SendHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import { staffAlertsApi } from "@/shared/api/staff-alerts-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useRoleLabel } from "@/shared/lib/role-label";
import type { BranchRole } from "@/shared/types/auth";
import { FieldLabel, TextArea } from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { cn } from "@/lib/utils";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

const MAX_LENGTH = 140;
const ROLES: BranchRole[] = [
  "ADMIN",
  "SUPERVISOR",
  "CASHIER",
  "WAITER",
  "KITCHEN",
  "BAR",
];
const FORBIDDEN_CHARS =
  /[\p{Cc}\u2028\u2029\u202A-\u202E\u2066-\u2069]/gu;

function defaultTargets(roles: readonly BranchRole[]): BranchRole[] {
  if (roles.includes("ADMIN") || roles.includes("SUPERVISOR")) {
    return ["WAITER", "KITCHEN", "BAR"];
  }

  if (roles.includes("KITCHEN") || roles.includes("BAR")) {
    return ["WAITER"];
  }

  if (roles.includes("WAITER")) {
    return ["KITCHEN", "BAR"];
  }

  return ["WAITER"];
}

type AlertComposerProps = {
  branchId: string;
  senderRoles: readonly BranchRole[];
};

export function AlertComposer({ branchId, senderRoles }: AlertComposerProps) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("StaffAlerts");
  const roleLabel = useRoleLabel();
  const queryClient = useQueryClient();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [targets, setTargets] = useState<BranchRole[]>(() =>
    defaultTargets(senderRoles)
  );

  const quickPhrases = [
    t("quickOutOfStock"),
    t("quickUrgentTable"),
    t("quickNeedHelp"),
    t("quickDelayed"),
  ];

  const mutation = useMutation({
    mutationKey: ["staff-alerts", "create"],
    mutationFn: (body: { message: string; targetRoles: BranchRole[] }) =>
      staffAlertsApi.create(
        useAdminSessionStore.getState().accessToken ?? "",
        { branchId, ...body }
      ),
    onSuccess: () => {
      setText("");
      toast.success(t("sentToast"));
      void queryClient.invalidateQueries({ queryKey: ["staff-alerts"] });
    },
  });

  const message = text.trim().replace(/ {2,}/g, " ");
  const noRoles = targets.length === 0;
  const canSend = message.length > 0 && !noRoles && !mutation.isPending;

  const toggleTarget = (role: BranchRole) =>
    setTargets((current) =>
      current.includes(role)
        ? current.filter((item) => item !== role)
        : [...current, role]
    );

  const applyPhrase = (phrase: string) => {
    setText((current) => `${phrase} ${current}`.slice(0, MAX_LENGTH));
    fieldRef.current?.focus();
  };

  const submit = (event?: FormEvent) => {
    event?.preventDefault();

    if (!canSend) {
      return;
    }

    mutation.mutate({
      message,
      targetRoles: ROLES.filter((role) => targets.includes(role)),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <h3 className="font-heading text-base font-bold">{t("composeTitle")}</h3>
      <div className="space-y-2">
        <p className="text-sm font-medium">{t("quickLabel")}</p>
        <div className="flex flex-wrap gap-2">
          {quickPhrases.map((phrase) => (
            <Button
              key={phrase}
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => applyPhrase(phrase)}
            >
              {phrase}
            </Button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <FieldLabel htmlFor="staff-alert-message">
            {t("messageLabel")}
          </FieldLabel>
          <span
            className="text-xs text-muted-foreground tabular-nums"
            aria-hidden="true"
          >
            {t("messageCounter", { count: text.length, max: MAX_LENGTH })}
          </span>
        </div>
        <TextArea
          id="staff-alert-message"
          ref={fieldRef}
          rows={2}
          maxLength={MAX_LENGTH}
          value={text}
          placeholder={t("messagePlaceholder")}
          onChange={(event) =>
            setText(event.target.value.replace(FORBIDDEN_CHARS, " "))
          }
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
        />
      </div>
      <div className="space-y-2">
        <p id="staff-alert-targets" className="text-sm font-medium">
          {t("targetsLabel")}
        </p>
        <div
          role="group"
          aria-labelledby="staff-alert-targets"
          className="flex flex-wrap gap-2"
        >
          {ROLES.map((role) => {
            const selected = targets.includes(role);

            return (
              <Button
                key={role}
                type="button"
                variant={selected ? "default" : "outline"}
                aria-pressed={selected}
                className={cn("h-11", !selected && "text-muted-foreground")}
                onClick={() => toggleTarget(role)}
              >
                {roleLabel.label(role)}
              </Button>
            );
          })}
        </div>
        {noRoles ? (
          <p
            id="staff-alert-no-roles"
            className="text-xs leading-6 text-muted-foreground"
          >
            {t("noRolesSelected")}
          </p>
        ) : null}
      </div>
      {mutation.isError ? (
        <InlineAlert role="alert">
          {apiErrorMessage(mutation.error, t("sendError"))}
        </InlineAlert>
      ) : null}
      <Button
        type="submit"
        title={viewAsLock.title}
        className="h-11 w-full"
        disabled={!canSend || viewAsLock.locked}
        aria-describedby={noRoles ? "staff-alert-no-roles" : undefined}
      >
        {mutation.isPending ? (
          <>
            <Spinner />
            {t("sending")}
          </>
        ) : (
          <>
            <SendHorizontal className="size-4" aria-hidden="true" />
            {t("send")}
          </>
        )}
      </Button>
    </form>
  );
}
