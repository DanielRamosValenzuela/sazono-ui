"use client";

import { useQuery } from "@tanstack/react-query";
import { Copy, MessageCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { authApi } from "@/shared/api/auth-api";
import { useClientReady } from "@/shared/lib/use-client-ready";
import { cn } from "@/lib/utils";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { getLastRestaurantSlug } from "@/features/admin-session/model/last-restaurant";
import { Card } from "@/components/ui/card";

export function TeamLoginLink() {
  const t = useTranslations("AdminStaff.loginLink");
  const locale = useLocale();
  const isClientReady = useClientReady();
  const session = useAdminSession();
  const slug =
    session.user?.restaurantSlug ??
    (isClientReady ? getLastRestaurantSlug() : null);

  const restaurantQuery = useQuery({
    queryKey: ["restaurant-by-slug", slug],
    enabled: Boolean(slug),
    retry: false,
    queryFn: () => authApi.getRestaurantBySlug(slug!),
  });

  if (!slug) {
    return null;
  }

  const url = `${window.location.origin}/${locale}/r/${encodeURIComponent(slug)}/login`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    t("whatsappText", { restaurant: restaurantQuery.data?.name ?? slug, url })
  )}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyError"));
    }
  };

  return (
    <Card
      aria-label={t("title")}
      variant="plain"
      as="section"
      data-tour="team-login-link"
      className="p-6 sm:p-8"
    >
      <h2 className="text-xl font-semibold">{t("title")}</h2>
      <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
        {t("description")}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <code className="min-w-0 flex-1 truncate rounded-xl border border-border/70 bg-background/60 px-3 py-2.5 text-sm">
          {url}
        </code>
        <Button
          type="button"
          variant="outline"
          className="h-11 rounded-full"
          onClick={() => void copy()}
        >
          <Copy className="size-4" />
          {t("copy")}
        </Button>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-11 rounded-full"
          )}
        >
          <MessageCircle className="size-4" />
          {t("whatsapp")}
        </a>
      </div>
    </Card>
  );
}
