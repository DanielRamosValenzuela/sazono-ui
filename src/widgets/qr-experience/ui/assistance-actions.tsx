"use client";

import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { BellRing, Check, Receipt } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { qrApi } from "@/shared/api/qr-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import type { TableAssistanceType } from "@/shared/types/floor";

const COOLDOWN_MS = 30_000;

const ICONS = {
  WAITER: BellRing,
  BILL: Receipt,
} as const;

type AssistanceButtonProps = {
  qrToken: string;
  type: TableAssistanceType;
};

function AssistanceButton({ qrToken, type }: AssistanceButtonProps) {
  const t = useTranslations("QrPage");
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooling, setCooling] = useState(false);

  useEffect(() => {
    if (!cooldownUntil) {
      return;
    }

    const timeoutId = window.setTimeout(
      () => setCooling(false),
      Math.max(0, cooldownUntil - Date.now())
    );

    return () => window.clearTimeout(timeoutId);
  }, [cooldownUntil]);

  const mutation = useMutation({
    mutationFn: () => qrApi.requestAssistance(qrToken, type),
    onSuccess: (response) => {
      const elapsed = Date.now() - Date.parse(response.requestedAt);
      const remaining = response.alreadyRequested
        ? Math.min(COOLDOWN_MS, Math.max(0, COOLDOWN_MS - elapsed))
        : COOLDOWN_MS;

      setCooldownUntil(Date.now() + remaining);
      setCooling(true);

      if (response.alreadyRequested) {
        toast.info(t("assist_already"));
        return;
      }

      toast.success(t(`assist_sentToast_${type}`));
    },
    onError: (error) => toast.error(apiErrorMessage(error, t("assist_error"))),
  });

  const Icon = ICONS[type];

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="h-auto min-h-12 w-full flex-col gap-1 rounded-2xl px-3 py-2.5 sm:flex-row sm:gap-2"
      disabled={mutation.isPending || cooling}
      onClick={() => mutation.mutate()}
    >
      {mutation.isPending ? (
        <Spinner className="size-4" />
      ) : cooling ? (
        <Check className="size-4 text-success" />
      ) : (
        <Icon className="size-4 text-primary" />
      )}
      <span className="whitespace-normal text-center leading-tight">
        {cooling ? t("assist_sent") : t(`assist_${type}`)}
      </span>
    </Button>
  );
}

export function AssistanceActions({ qrToken }: { qrToken: string }) {
  const t = useTranslations("QrPage");

  return (
    <section aria-label={t("assist_title")} className="mt-3">
      <div className="grid grid-cols-2 gap-2">
        <AssistanceButton qrToken={qrToken} type="WAITER" />
        <AssistanceButton qrToken={qrToken} type="BILL" />
      </div>
    </section>
  );
}
