"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ApiError, isApiTimeout } from "@/shared/api/http-client";
import {
  isTransferUnavailable,
  readImportReport,
} from "@/shared/api/menu-transfer-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import type {
  ImportMenuResponse,
  ImportReport,
} from "@/shared/types/menu-transfer";

export type TransferNotice = {
  tone: "danger" | "warning";
  text: string;
  hint?: string;
};

type UseTransferFlowOptions = {
  inputKey: string;
  canRun: boolean;
  runPreview: () => Promise<ImportReport>;
  runCommit: () => Promise<ImportMenuResponse>;
  onCommitted: (response: ImportMenuResponse) => void;
  onUncertain: () => void;
};

function isUnknownOutcome(error: unknown) {
  return (
    isApiTimeout(error) ||
    (error instanceof ApiError &&
      (error.status === 0 || error.status === 502 || error.status === 504))
  );
}

export function useTransferFlow({
  inputKey,
  canRun,
  runPreview,
  runCommit,
  onCommitted,
  onUncertain,
}: UseTransferFlowOptions) {
  const t = useTranslations("MenuStudio");
  const [report, setReport] = useState<ImportReport | null>(null);
  const [previewedKey, setPreviewedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<TransferNotice | null>(null);

  const showUnavailable = () =>
    setNotice({ tone: "warning", text: t("transferUnavailable") });

  const previewMutation = useMutation({
    mutationFn: runPreview,
    onMutate: () => setNotice(null),
    onSuccess: (result) => setReport(result),
    onError: (error) => {
      setReport(null);

      if (isTransferUnavailable(error)) {
        showUnavailable();
        return;
      }

      setNotice({
        tone: "danger",
        text: apiErrorMessage(error, t("transferActionError")),
      });
    },
  });

  const commitMutation = useMutation({
    mutationFn: runCommit,
    onMutate: () => setNotice(null),
    onSuccess: (response) => onCommitted(response),
    onError: (error) => {
      const failedReport = readImportReport(error);

      if (failedReport) {
        setReport(failedReport);
        setPreviewedKey(inputKey);
        return;
      }

      if (isTransferUnavailable(error)) {
        showUnavailable();
        return;
      }

      setPreviewedKey(null);
      setReport(null);

      if (isUnknownOutcome(error)) {
        onUncertain();
        setNotice({
          tone: "warning",
          text: t("transferTimeout"),
          hint: t("transferReselectHint"),
        });
        return;
      }

      toast.error(apiErrorMessage(error, t("transferActionError")));
    },
  });

  const preview = () => {
    if (!canRun || previewMutation.isPending || commitMutation.isPending) {
      return;
    }

    const key = inputKey;

    previewMutation.mutate(undefined, {
      onSuccess: () => setPreviewedKey(key),
      onError: () => setPreviewedKey(null),
    });
  };

  const commit = () => {
    if (
      !canRun ||
      !report?.valid ||
      previewedKey !== inputKey ||
      previewMutation.isPending ||
      commitMutation.isPending
    ) {
      return;
    }

    commitMutation.mutate();
  };

  const isFresh = previewedKey !== null && previewedKey === inputKey;

  return {
    report,
    notice,
    isFresh,
    isStale: report !== null && !isFresh,
    isPreviewing: previewMutation.isPending,
    isCommitting: commitMutation.isPending,
    isBusy: previewMutation.isPending || commitMutation.isPending,
    canCommit: canRun && Boolean(report?.valid) && isFresh,
    preview,
    commit,
  };
}
