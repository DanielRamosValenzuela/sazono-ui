"use client";

import { useCallback, useState } from "react";
import { useCountdown } from "@/shared/lib/use-countdown";
import {
  readApprovalPinFailure,
  type ApprovalPinFailure,
} from "./approval-pin-failure";

type StoredFailure = { failure: ApprovalPinFailure; approverId: string };

export function useApprovalPinFeedback(approverId: string) {
  const [stored, setStored] = useState<StoredFailure | null>(null);
  const visible =
    stored &&
    !(
      stored.approverId !== approverId &&
      (stored.failure.kind === "invalid" || stored.failure.scope === "approver")
    )
      ? stored.failure
      : null;
  const countdown = useCountdown(
    visible?.kind === "locked" ? visible.lockedUntil : null,
  );
  const hasExpired = visible?.kind === "locked" && !countdown.isActive;

  const capture = useCallback(
    (error: unknown) => {
      const failure = readApprovalPinFailure(error);

      setStored(failure ? { failure, approverId } : null);

      return failure !== null;
    },
    [approverId],
  );

  const clear = useCallback(() => setStored(null), []);

  const clearInvalid = useCallback(
    () =>
      setStored((current) =>
        current?.failure.kind === "invalid" ? null : current,
      ),
    [],
  );

  return {
    failure: visible,
    countdown,
    isLocked: visible?.kind === "locked" && countdown.isActive,
    hasExpired,
    capture,
    clear,
    clearInvalid,
  };
}

export type ApprovalPinFeedback = ReturnType<typeof useApprovalPinFeedback>;
