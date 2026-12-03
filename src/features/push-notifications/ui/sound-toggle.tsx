"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { deviceTokensApi } from "@/shared/api/device-tokens-api";
import { playChime, unlockChime } from "@/shared/lib/chime";
import {
  setPushSoundEnabled,
  useCurrentFcmToken,
  usePushPermission,
  usePushSoundEnabled,
} from "../model/device-token-registry";

export function SoundToggle() {
  const t = useTranslations("KitchenBoard");
  const accessToken = useAdminSession().accessToken;
  const fcmToken = useCurrentFcmToken();
  const permission = usePushPermission();
  const permissionDenied = permission === "denied";
  const enabled = usePushSoundEnabled();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!accessToken || !fcmToken) {
      return;
    }
    let cancelled = false;
    deviceTokensApi
      .getSound(accessToken, fcmToken)
      .then(({ soundEnabled }) => {
        if (!cancelled) {
          setPushSoundEnabled(soundEnabled);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [accessToken, fcmToken]);

  const toggle = async () => {
    if (permissionDenied) {
      toast.warning(t("soundPermissionDenied"));
      return;
    }
    if (busy) {
      return;
    }
    const next = !enabled;
    const unlocking = next ? unlockChime() : null;
    setBusy(true);
    try {
      if (accessToken && fcmToken) {
        await deviceTokensApi.setSound(accessToken, fcmToken, next);
      }
      setPushSoundEnabled(next);
      if (unlocking && (await unlocking)) {
        playChime();
      }
      toast.success(t(next ? "soundOnToast" : "soundOffToast"));
    } catch {
      toast.error(t("soundError"));
    } finally {
      setBusy(false);
    }
  };

  const label = permissionDenied
    ? t("soundPermissionDenied")
    : t(enabled ? "soundOn" : "soundOff");
  const Icon = permissionDenied || !enabled ? VolumeOff : Volume2;

  return (
    <Button
      type="button"
      variant="outline"
      className="size-11 p-0"
      title={label}
      aria-label={label}
      aria-pressed={enabled && !permissionDenied}
      disabled={busy}
      onClick={() => void toggle()}
    >
      <Icon className="size-5" />
    </Button>
  );
}
