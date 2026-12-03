"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useOnlineStatus } from "@/shared/lib/use-online-status";
import { cn } from "@/lib/utils";

type OnlineStatusBannerProps = {
  className?: string;
};

export function OnlineStatusBanner({ className }: OnlineStatusBannerProps) {
  const t = useTranslations("Connectivity");
  const queryClient = useQueryClient();
  const isOnline = useOnlineStatus();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!isOnline) {
      wasOffline.current = true;
      return;
    }

    if (wasOffline.current) {
      wasOffline.current = false;
      toast.success(t("restored"));
      void queryClient.invalidateQueries();
    }
  }, [isOnline, queryClient, t]);

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-2 border-b border-amber-500/40 bg-amber-500/15 px-4 py-2 text-sm font-medium text-amber-900 dark:text-amber-200",
        className
      )}
    >
      <WifiOff className="size-4 shrink-0" />
      {t("offline")}
    </div>
  );
}
