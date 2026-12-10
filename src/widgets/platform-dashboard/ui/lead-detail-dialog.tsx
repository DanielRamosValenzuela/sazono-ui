"use client";

import type { ReactNode } from "react";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatAppDateTime } from "@/shared/lib/format";
import type { StatusTone } from "@/shared/lib/status-tone";
import type { Lead } from "@/shared/types/leads";
import { mailtoUrl, telUrl, whatsappUrl } from "../lib/lead-contact";

type LeadDetailDialogProps = {
  lead: Lead;
  locale: string;
  intentLabel: string;
  statusLabel: string;
  statusTone: StatusTone;
  onClose: () => void;
};

export function LeadDetailDialog({
  lead,
  locale,
  intentLabel,
  statusLabel,
  statusTone,
  onClose,
}: LeadDetailDialogProps) {
  const t = useTranslations("AdminLeads");
  const mail = mailtoUrl(lead.email);
  const tel = telUrl(lead.phone);
  const whatsapp = whatsappUrl(lead.phone);
  const actionClass = cn(
    buttonVariants({ variant: "outline", size: "lg" }),
    "min-w-0 flex-1"
  );

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-xl p-4 sm:p-6">
        <DialogHeader className="pr-10">
          <DialogTitle className="break-words">{lead.name}</DialogTitle>
          <DialogDescription>
            {t("detailDescription", {
              date: formatAppDateTime(lead.createdAt, locale, {
                dateStyle: "long",
                timeStyle: "short",
              }),
            })}
          </DialogDescription>
        </DialogHeader>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <DetailField label={t("columnEmail")}>
            {mail ? (
              <a
                href={mail}
                className="break-all underline-offset-4 hover:underline"
              >
                {lead.email}
              </a>
            ) : (
              <span className="break-all">{lead.email}</span>
            )}
          </DetailField>
          <DetailField label={t("fieldPhone")}>
            {lead.phone && tel ? (
              <a href={tel} className="underline-offset-4 hover:underline">
                {lead.phone}
              </a>
            ) : (
              "—"
            )}
          </DetailField>
          <DetailField label={t("columnBusiness")}>
            <span className="break-words">{lead.businessName ?? "—"}</span>
          </DetailField>
          <DetailField label={t("columnIntent")}>
            <Badge variant="outline">{intentLabel}</Badge>
          </DetailField>
          <DetailField label={t("columnStatus")}>
            <Badge variant={statusTone}>{statusLabel}</Badge>
          </DetailField>
          <DetailField label={t("columnDate")}>
            {formatAppDateTime(lead.createdAt, locale, {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </DetailField>
        </dl>

        <section aria-labelledby="lead-detail-message" className="grid gap-1.5">
          <h3 id="lead-detail-message" className="text-xs text-muted-foreground">
            {t("fieldMessage")}
          </h3>
          {lead.message ? (
            <p tabIndex={0} className="max-h-64 overflow-y-auto rounded-xl border border-border/70 bg-background/60 p-3 text-sm leading-6 break-words whitespace-pre-wrap">
              {lead.message}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">{t("noMessage")}</p>
          )}
        </section>

        <div className="flex flex-wrap gap-2">
          {mail ? (
            <a href={mail} className={actionClass}>
              <Mail />
              {t("actionEmail")}
            </a>
          ) : null}
          {tel ? (
            <a href={tel} className={actionClass}>
              <Phone />
              {t("actionCall")}
            </a>
          ) : null}
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={actionClass}
            >
              <MessageCircle />
              {t("actionWhatsapp")}
            </a>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DetailField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  );
}
