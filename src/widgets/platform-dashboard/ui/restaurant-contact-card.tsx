"use client";

import { MessageCircle, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { telUrl, whatsappUrl } from "../lib/lead-contact";

type RestaurantContactCardProps = {
  phone: string | null | undefined;
  canEdit: boolean;
};

const actionClass = cn(
  buttonVariants({ variant: "outline", size: "sm" }),
  "min-h-11 pointer-fine:min-h-0"
);

export function RestaurantContactCard({
  phone,
  canEdit,
}: RestaurantContactCardProps) {
  const t = useTranslations("RestaurantDetail.contact");
  const tel = telUrl(phone);
  const whatsapp = phone?.startsWith("+") ? whatsappUrl(phone) : null;

  return (
    <section
      aria-label={t("title")}
      className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border/70 bg-card px-4 py-3 text-sm"
    >
      <span className="text-xs text-muted-foreground">{t("title")}</span>
      {phone && tel ? (
        <>
          <a
            href={tel}
            className="font-medium tabular-nums underline-offset-4 hover:underline"
          >
            {phone}
          </a>
          <span className="flex flex-wrap gap-2">
            <a href={tel} className={actionClass}>
              <Phone aria-hidden="true" />
              {t("call")}
            </a>
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={actionClass}
              >
                <MessageCircle aria-hidden="true" />
                {t("whatsapp")}
              </a>
            ) : null}
          </span>
        </>
      ) : (
        <>
          <span className="font-medium">{t("notRegistered")}</span>
          {canEdit ? (
            <span className="text-xs text-muted-foreground">{t("addHint")}</span>
          ) : null}
        </>
      )}
    </section>
  );
}
