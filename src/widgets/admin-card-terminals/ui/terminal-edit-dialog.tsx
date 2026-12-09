"use client";

import { useState, type FormEvent } from "react";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cardTerminalsApi } from "@/shared/api/card-terminals-api";
import type { CardTerminal } from "@/shared/types/card-terminals";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  CheckboxRow,
  FieldGroup,
  FieldHint,
  FieldLabel,
  TextInput,
} from "@/shared/ui/form-controls";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

type TerminalEditDialogProps = {
  terminal: CardTerminal | null;
  token: string | null;
  branchId: string;
  onClose: () => void;
  onSaved: () => void;
};

export function TerminalEditDialog({
  terminal,
  token,
  branchId,
  onClose,
  onSaved,
}: TerminalEditDialogProps) {
  return (
    <Dialog open={terminal !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-lg">
        {terminal ? (
          <TerminalEditForm
            key={terminal.id}
            terminal={terminal}
            token={token}
            branchId={branchId}
            onClose={onClose}
            onSaved={onSaved}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function TerminalEditForm({
  terminal,
  token,
  branchId,
  onClose,
  onSaved,
}: Omit<TerminalEditDialogProps, "terminal"> & { terminal: CardTerminal }) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("CardTerminals.admin");
  const isPoint = terminal.adapter === "MERCADO_PAGO_POINT";
  const wasTest = terminal.config.testMode !== false;
  const [name, setName] = useState(terminal.name);
  const [externalId, setExternalId] = useState(terminal.externalId ?? "");
  const [testMode, setTestMode] = useState(wasTest);
  const [delay, setDelay] = useState(
    String(Math.round(Number(terminal.config.delayMs ?? 4000) / 1000))
  );
  const [confirmLive, setConfirmLive] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      cardTerminalsApi.update(token!, branchId, terminal.id, {
        name: name.trim(),
        ...(isPoint
          ? {
              externalId: externalId.trim(),
              config: { ...terminal.config, testMode },
            }
          : {
              config: {
                ...terminal.config,
                delayMs: Math.max(0, Number(delay) || 0) * 1000,
              },
            }),
      }),
    onSuccess: () => {
      toast.success(t("updated"));
      onSaved();
      onClose();
    },
    onError: (error) => {
      setConfirmLive(false);
      toast.error(apiErrorMessage(error, t("updateError")));
    },
  });

  const valid = name.trim().length > 0 && (!isPoint || externalId.trim());
  const goingLive = isPoint && wasTest && !testMode;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid || mutation.isPending) {
      return;
    }
    if (goingLive) {
      setConfirmLive(true);

      return;
    }
    mutation.mutate();
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{t("editTitle")}</DialogTitle>
      </DialogHeader>

      <FieldGroup>
        <FieldLabel htmlFor="edit-terminal-name">{t("name")}</FieldLabel>
        <TextInput
          id="edit-terminal-name"
          value={name}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
        />
      </FieldGroup>

      {isPoint ? (
        <>
          <FieldGroup>
            <FieldLabel htmlFor="edit-terminal-external">
              {t("externalId")}
            </FieldLabel>
            <TextInput
              id="edit-terminal-external"
              value={externalId}
              maxLength={120}
              onChange={(event) => setExternalId(event.target.value)}
            />
            <FieldHint>{t("externalIdHint")}</FieldHint>
          </FieldGroup>
          <CheckboxRow className="min-h-11 items-start">
            <input
              type="checkbox"
              className="mt-0.5 size-5"
              checked={testMode}
              onChange={(event) => setTestMode(event.target.checked)}
            />
            <span>
              {t("testMode")}
              <span className="block text-xs text-muted-foreground">
                {t("testModeHint")}
              </span>
            </span>
          </CheckboxRow>
          {!testMode ? (
            <InlineAlert
              role="alert"
              tone="warning"
              className="rounded-xl p-3 text-sm font-medium"
            >
              {t("liveWarning")}
            </InlineAlert>
          ) : null}
        </>
      ) : (
        <FieldGroup>
          <FieldLabel htmlFor="edit-terminal-delay">{t("delay")}</FieldLabel>
          <TextInput
            id="edit-terminal-delay"
            type="number"
            inputMode="numeric"
            min={0}
            value={delay}
            onChange={(event) => setDelay(event.target.value)}
          />
          <FieldHint>{t("delayHint")}</FieldHint>
        </FieldGroup>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row-reverse sm:justify-start">
        <Button
          type="submit"
          title={viewAsLock.title}
          size="lg"
          disabled={!valid || mutation.isPending || viewAsLock.locked}
          className="w-full rounded-full sm:w-auto"
        >
          {mutation.isPending ? <Spinner /> : null}
          {t("save")}
        </Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          disabled={mutation.isPending}
          onClick={onClose}
          className="w-full rounded-full sm:w-auto"
        >
          {t("cancel")}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmLive}
        onOpenChange={setConfirmLive}
        title={t("liveConfirmTitle")}
        description={t("liveConfirmDescription")}
        confirmLabel={t("liveConfirmAction")}
        tone="warning"
        isPending={mutation.isPending}
        onConfirm={() => mutation.mutate()}
      />
    </form>
  );
}
