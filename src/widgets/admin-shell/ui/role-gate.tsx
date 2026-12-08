"use client";

import { useEffect, type PropsWithChildren } from "react";
import { ShieldAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { Card } from "@/components/ui/card";
import { resolveRoleGate, type RoleGateAllow } from "../lib/resolve-role-gate";

type RoleGateProps = PropsWithChildren<{
  allow: RoleGateAllow;
}>;

export function RoleGate({ allow, children }: RoleGateProps) {
  const t = useTranslations("AdminShell");
  const session = useAdminSession();
  const router = useRouter();
  const ready = session.isClientReady && Boolean(session.user);
  const outcome = ready ? resolveRoleGate(allow, session) : null;

  useEffect(() => {
    if (outcome === "redirectPlatform") {
      router.replace("/admin");
    }
  }, [outcome, router]);

  if (outcome === null || outcome === "redirectPlatform") {
    return null;
  }

  if (outcome === "denied") {
    return (
      <Card variant="plain" className="flex flex-col items-center gap-4 px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldAlert className="size-6" />
        </span>
        <div>
          <h1 className="text-xl font-semibold">{t("accessDeniedTitle")}</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            {t("accessDeniedDescription")}
          </p>
        </div>
        <Link
          href={session.canViewFullReports ? "/admin" : "/staff"}
          className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-border bg-card px-5 text-sm font-medium transition-colors hover:bg-muted"
        >
          {t("backToOverview")}
        </Link>
      </Card>
    );
  }

  return <>{children}</>;
}
