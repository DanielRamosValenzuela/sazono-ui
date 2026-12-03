"use client";

import type { PropsWithChildren } from "react";
import { AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";

export function InactiveBranchesGate({ children }: PropsWithChildren) {
  const t = useTranslations("AdminShell");
  const session = useAdminSession();

  if (!session.hasOnlyInactiveBranches) {
    return <>{children}</>;
  }

  return (
    <section
      role="alert"
      className="rounded-4xl border border-destructive/20 bg-destructive/8 p-5 text-destructive"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-1 size-5 shrink-0" />
        <div>
          <h1 className="font-semibold">{t("inactiveBranchesTitle")}</h1>
          <p className="mt-2 text-sm leading-7 text-foreground/80">
            {t("inactiveBranchesDescription")}
          </p>
        </div>
      </div>
    </section>
  );
}
