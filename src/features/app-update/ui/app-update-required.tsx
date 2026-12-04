"use client";

import { Download } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import type { StaffAppConfig } from "@/shared/api/app-config-api";
import {
  formatAppVersion,
  type NativeAppVersion,
} from "../model/native-app-version";

type AppUpdateRequiredProps = {
  version: NativeAppVersion;
  config: StaffAppConfig | null;
  isRechecking: boolean;
  rechecked: boolean;
  onRecheck: () => void;
};

function safeDownloadUrl(downloadUrl: string | null) {
  if (!downloadUrl || !downloadUrl.startsWith("https://")) {
    return null;
  }

  try {
    return new URL(downloadUrl).host !== window.location.host
      ? downloadUrl
      : null;
  } catch {
    return null;
  }
}

export function AppUpdateRequired({
  version,
  config,
  isRechecking,
  rechecked,
  onRecheck,
}: AppUpdateRequiredProps) {
  const t = useTranslations("AdminShell.appUpdate");
  const downloadUrl = safeDownloadUrl(config?.downloadUrl ?? null);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh flex-col items-center justify-center px-6 py-10 text-center"
    >
      <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Download className="size-7" aria-hidden="true" />
      </div>
      <h1 className="mt-5 font-heading text-2xl font-bold">{t("title")}</h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        {t("description")}
      </p>
      <p className="mt-4 text-sm font-medium">
        {t("currentVersion", { version: formatAppVersion(version) })}
      </p>
      {config?.latestVersionName ? (
        <p className="mt-1 text-sm text-muted-foreground">
          {t("latestVersion", { version: config.latestVersionName })}
        </p>
      ) : null}
      <div className="mt-6 flex w-full max-w-xs flex-col gap-3">
        {downloadUrl ? (
          <a
            href={downloadUrl}
            rel="noreferrer"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-11 min-h-11 rounded-full",
            )}
          >
            {t("download")}
          </a>
        ) : (
          <p className="text-sm text-muted-foreground">{t("noDownload")}</p>
        )}
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="h-11 min-h-11 rounded-full"
          disabled={isRechecking}
          onClick={onRecheck}
        >
          {isRechecking ? (
            <>
              <Spinner />
              {t("rechecking")}
            </>
          ) : (
            t("recheck")
          )}
        </Button>
      </div>
      <p role="status" className="mt-4 min-h-5 text-sm text-muted-foreground">
        {rechecked && !isRechecking ? t("stillOutdated") : null}
      </p>
    </main>
  );
}
