"use client";

import { useTranslations } from "next-intl";
import { ApiError } from "@/shared/api/http-client";
import { getApiErrorCode } from "@/shared/lib/api-error-code";

export function useQrPayErrorText() {
  const t = useTranslations("QrPage");

  return (error: unknown) => {
    const code = getApiErrorCode(error);

    if (code === "PAYMENT_IN_PROGRESS") {
      return t("pay_inProgressToast");
    }

    if (code === "PAYMENT_TEMPORARILY_BLOCKED") {
      return t("pay_blockedToast");
    }

    if (code === "TIP_TOO_HIGH") {
      return t("pay_tipTooHighToast");
    }

    if (code === "PAYMENT_EXCEEDS_REMAINING") {
      return t("pay_billChangedToast");
    }

    if (code === "BILL_HAS_ACTIVE_CHARGE") {
      return t("pay_activeChargeToast");
    }

    if (
      code === "PAYMENT_REJECTED" ||
      (error instanceof ApiError && error.status === 409)
    ) {
      return t("pay_offlineUnavailableToast");
    }

    return t("pay_errorToast");
  };
}
