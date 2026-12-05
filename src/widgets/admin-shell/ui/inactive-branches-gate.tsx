"use client";

import type { PropsWithChildren } from "react";
import { AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { InlineAlert } from "@/shared/ui/inline-alert";

export function InactiveBranchesGate({ children }: PropsWithChildren) {
  const t = useTranslations("AdminShell");
  const session = useAdminSession();

  if (!session.hasOnlyInactiveBranches) {
    return <>{children}</>;
  }

  return (
    <InlineAlert
      role="alert"
      tone="danger"
      className="rounded-4xl p-5 text-base"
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
    </InlineAlert>
  );
}
