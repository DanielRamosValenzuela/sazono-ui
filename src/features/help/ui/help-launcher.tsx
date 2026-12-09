"use client";

import { Suspense, useRef, useState } from "react";
import { CircleHelp } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { AuthenticatedProfile } from "@/shared/types/auth";
import { HelpPanel, preloadHelpPanel } from "./lazy-help-panel";

export function HelpLauncher({ user }: { user: AuthenticatedProfile | null }) {
  const t = useTranslations("AdminShell");
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const skipClick = useRef(false);

  return (
    <>
      <Button
        ref={anchorRef}
        type="button"
        variant="ghost"
        className="size-11 rounded-full p-0"
        aria-label={t("helpOpen")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerEnter={preloadHelpPanel}
        onFocus={preloadHelpPanel}
        onPointerDown={() => {
          skipClick.current = open;
        }}
        onClick={() => {
          if (skipClick.current) {
            skipClick.current = false;
            return;
          }

          setOpen(true);
        }}
      >
        <CircleHelp className="size-5" aria-hidden="true" />
      </Button>
      {open ? (
        <Suspense fallback={null}>
          <HelpPanel user={user} anchorRef={anchorRef} onClose={() => setOpen(false)} />
        </Suspense>
      ) : null}
    </>
  );
}
