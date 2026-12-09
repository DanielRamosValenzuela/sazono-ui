"use client";

import { useEffect, useRef } from "react";
import { EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { viewAsDurationMinutes, type ViewAsMeta } from "@/shared/lib/view-as";

type ViewAsEndGateProps = {
  meta: ViewAsMeta;
};

export function ViewAsEndGate({ meta }: ViewAsEndGateProps) {
  const t = useTranslations("ViewAs.gate");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const values = {
    restaurant: meta.restaurant.name,
    minutes: viewAsDurationMinutes(meta),
  };

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-screen flex-col items-center justify-center px-6 text-center"
    >
      <EyeOff className="size-10 text-muted-foreground" aria-hidden="true" />
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-4 font-heading text-2xl font-bold outline-none"
      >
        {t("title")}
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        {t(meta.endReason === "exited" ? "descriptionExited" : "descriptionEnded", values)}
      </p>
      <Button
        type="button"
        size="lg"
        className="mt-6 rounded-full"
        onClick={() => window.close()}
      >
        {t("close")}
      </Button>
      <p className="mt-3 max-w-sm text-xs text-muted-foreground">
        {t("closeHint")}
      </p>
    </main>
  );
}
