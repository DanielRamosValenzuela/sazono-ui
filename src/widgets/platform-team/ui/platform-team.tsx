"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { AdminsCard } from "./admins-card";
import { CreateSupportDialog } from "./create-support-dialog";
import { SupportSessionsCard } from "./support-sessions-card";

export function PlatformTeam() {
  const t = useTranslations("PlatformTeam");
  const { accessToken, isClientReady, isPlatformOwner } = useAdminSession();
  const [createOpen, setCreateOpen] = useState(false);
  const enabled = isClientReady && isPlatformOwner && Boolean(accessToken);

  if (!accessToken) {
    return null;
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <Button size="lg" onClick={() => setCreateOpen(true)}>
          <Plus />
          {t("createCta")}
        </Button>
      </header>

      <AdminsCard accessToken={accessToken} enabled={enabled} />
      <SupportSessionsCard accessToken={accessToken} enabled={enabled} />

      <CreateSupportDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        accessToken={accessToken}
      />
    </div>
  );
}
