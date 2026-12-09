"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Capacitor } from "@capacitor/core";
import { useMutation } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { useAdminSessionStore } from "@/features/admin-session/model/admin-session.store";
import {
  supportSessionsApi,
  type StartSupportSessionResponse,
} from "@/shared/api/support-sessions-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { FieldGroup, FieldHint, FieldLabel, TextArea } from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import {
  openViewAsTab,
  removeViewAsHandoff,
  writeViewAsHandoff,
} from "../model/handoff";
import { isSessionLimitError } from "../model/session-limit";

const OpenSessionsList = dynamic(
  () => import("./open-sessions-list").then((module) => module.OpenSessionsList),
  { ssr: false }
);

export const VIEW_AS_REASON_MIN = 10;
export const VIEW_AS_REASON_MAX = 500;

type ViewAsButtonProps = {
  restaurantId: string;
  restaurantName: string;
};

export function ViewAsButton({ restaurantId, restaurantName }: ViewAsButtonProps) {
  const t = useTranslations("ViewAs.dialog");
  const locale = useLocale();
  const accessToken = useAdminSessionStore((state) => state.accessToken);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [blocked, setBlocked] = useState<StartSupportSessionResponse | null>(null);
  const trimmed = reason.trim();
  const valid =
    trimmed.length >= VIEW_AS_REASON_MIN && trimmed.length <= VIEW_AS_REASON_MAX;

  const close = () => {
    setOpen(false);
    setReason("");
    setBlocked(null);
  };

  const startMutation = useMutation({
    mutationFn: () =>
      supportSessionsApi.start(accessToken ?? "", {
        restaurantId,
        reason: trimmed,
      }),
    onSuccess: (session) => {
      writeViewAsHandoff(session);

      if (openViewAsTab(locale, session.sessionId)) {
        close();
        return;
      }

      setBlocked(session);
    },
  });

  const cancel = () => {
    if (blocked) {
      removeViewAsHandoff(blocked.sessionId);
      void supportSessionsApi
        .end(accessToken ?? "", blocked.sessionId)
        .catch(() => undefined);
    }

    startMutation.reset();
    close();
  };

  if (Capacitor.isNativePlatform()) {
    return null;
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="ml-auto"
        onClick={() => setOpen(true)}
      >
        <Eye className="size-4" aria-hidden="true" />
        {t("trigger")}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && !startMutation.isPending) {
            cancel();
          }
        }}
      >
        <DialogContent showCloseButton={false} className="max-w-md">
          {blocked ? (
            <>
              <DialogHeader>
                <DialogTitle>{t("blockedTitle")}</DialogTitle>
                <DialogDescription>{t("blockedDescription")}</DialogDescription>
              </DialogHeader>
              <DialogFooter className="flex-col-reverse gap-3 sm:flex-row-reverse sm:justify-start">
                <Button
                  type="button"
                  size="lg"
                  className="w-full rounded-full sm:w-auto"
                  onClick={() => {
                    if (openViewAsTab(locale, blocked.sessionId)) {
                      close();
                    }
                  }}
                >
                  {t("open")}
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  className="w-full rounded-full sm:w-auto"
                  onClick={cancel}
                >
                  {t("cancel")}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (valid && !startMutation.isPending) {
                  startMutation.mutate();
                }
              }}
            >
              <DialogHeader>
                <DialogTitle>{t("title", { restaurant: restaurantName })}</DialogTitle>
                <DialogDescription>{t("description")}</DialogDescription>
              </DialogHeader>
              <ul className="list-disc space-y-1 pl-5 text-sm leading-6">
                <li>{t("pointReadOnly")}</li>
                <li>{t("pointDuration")}</li>
                <li>{t("pointAudited")}</li>
              </ul>
              <FieldGroup>
                <FieldLabel htmlFor="view-as-reason">{t("reasonLabel")}</FieldLabel>
                <TextArea
                  id="view-as-reason"
                  rows={3}
                  maxLength={VIEW_AS_REASON_MAX}
                  value={reason}
                  disabled={startMutation.isPending}
                  placeholder={t("reasonHint")}
                  onChange={(event) => setReason(event.target.value)}
                />
                <FieldHint
                  className={
                    trimmed.length > 0 && !valid ? "text-destructive" : undefined
                  }
                >
                  {t("reasonCounter", {
                    count: trimmed.length,
                    min: VIEW_AS_REASON_MIN,
                    max: VIEW_AS_REASON_MAX,
                  })}
                </FieldHint>
              </FieldGroup>
              {startMutation.isError ? (
                <InlineAlert>
                  {apiErrorMessage(startMutation.error, t("error"))}
                </InlineAlert>
              ) : null}
              {isSessionLimitError(startMutation.error) ? (
                <OpenSessionsList accessToken={accessToken ?? ""} />
              ) : null}
              <DialogFooter className="flex-col-reverse gap-3 sm:flex-row-reverse sm:justify-start">
                <Button
                  type="submit"
                  size="lg"
                  className="w-full rounded-full sm:w-auto"
                  disabled={!valid || startMutation.isPending}
                >
                  {startMutation.isPending ? <Spinner /> : null}
                  {t("submit")}
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  className="w-full rounded-full sm:w-auto"
                  disabled={startMutation.isPending}
                  onClick={cancel}
                >
                  {t("cancel")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
