"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { isViewAsTab, subscribeViewAs } from "./view-as";

export function useViewAsLock() {
  const t = useTranslations("Confirm");
  const locked = useSyncExternalStore(subscribeViewAs, isViewAsTab, isViewAsTab);

  return {
    locked,
    title: locked ? t("viewAsReadOnly") : undefined,
    exportTitle: locked ? t("viewAsNoExport") : undefined,
  };
}
