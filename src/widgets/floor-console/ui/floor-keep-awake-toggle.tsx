"use client";

import { SunMedium } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  isKeepAwakeSupported,
  useKeepAwake,
} from "@/features/print-client/native/keep-awake";
import {
  setFloorKeepAwake,
  useFloorKeepAwake,
} from "@/shared/lib/keep-awake-preference";
import { useClientReady } from "@/shared/lib/use-client-ready";

export function FloorKeepAwakeToggle() {
  const t = useTranslations("FloorConsole");
  const ready = useClientReady();
  const enabled = useFloorKeepAwake();
  const supported = ready && isKeepAwakeSupported();

  useKeepAwake(enabled && supported);

  if (!supported) {
    return null;
  }

  const toggle = () => {
    const next = !enabled;

    setFloorKeepAwake(next);
    toast.success(t(next ? "keepAwakeOnToast" : "keepAwakeOffToast"));
  };

  return (
    <Button
      type="button"
      variant={enabled ? "default" : "outline"}
      className="h-11 min-w-11 rounded-full"
      aria-pressed={enabled}
      title={t("keepAwakeTitle")}
      onClick={toggle}
    >
      <SunMedium aria-hidden="true" />
      {t("keepAwakeLabel")}
    </Button>
  );
}
