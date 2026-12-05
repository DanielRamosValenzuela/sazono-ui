"use client";

import { useEffect, useRef } from "react";
import { CircleAlert, Clock } from "lucide-react";
import { useTranslations } from "next-intl";
import { InlineAlert } from "@/shared/ui/inline-alert";
import type { ApprovalPinFeedback } from "../model/use-approval-pin-feedback";

type ApprovalPinAlertProps = {
  feedback: ApprovalPinFeedback;
};

export function ApprovalPinAlert({ feedback }: ApprovalPinAlertProps) {
  const t = useTranslations("ApprovalPin");
  const { failure, countdown, hasExpired } = feedback;
  const ref = useRef<HTMLDivElement>(null);
  const signature = failure
    ? `${failure.kind}:${failure.kind === "invalid" ? failure.attemptsRemaining : failure.lockedUntil}:${hasExpired}`
    : "";

  useEffect(() => {
    if (signature) {
      ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [signature]);

  if (!failure) {
    return null;
  }

  if (failure.kind === "invalid") {
    return (
      <InlineAlert
        ref={ref}
        role="alert"
        className="flex scroll-mb-32 items-start gap-2 rounded-xl px-3 py-2 text-sm"
      >
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {failure.attemptsRemaining === null
          ? t("invalid")
          : t("invalidAttempts", { count: failure.attemptsRemaining })}
      </InlineAlert>
    );
  }

  if (hasExpired) {
    return (
      <InlineAlert
        ref={ref}
        tone="success"
        role="status"
        className="scroll-mb-32 rounded-xl px-3 py-2 text-sm"
      >
        {t("unlocked")}
      </InlineAlert>
    );
  }

  return (
    <InlineAlert
      ref={ref}
      role="alert"
      className="flex scroll-mb-32 items-start gap-2 rounded-xl px-3 py-2 text-sm"
    >
      <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 space-y-1">
        <span className="block">
          {failure.scope === "requester" ? t("blocked") : t("locked")}
        </span>
        <span
          role="timer"
          aria-live="off"
          className="block font-semibold tabular-nums"
        >
          {t("countdown", { time: countdown.label })}
        </span>
      </span>
    </InlineAlert>
  );
}
