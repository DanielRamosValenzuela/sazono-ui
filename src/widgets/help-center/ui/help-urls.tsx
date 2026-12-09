"use client";

import type { MouseEvent, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import {
  helpHref,
  nextHelpSearch,
  type HelpUrlParams,
} from "@/features/help/model/help-url";

export function writeHelpUrl(updates: HelpUrlParams, mode: "push" | "replace") {
  const url = `${window.location.pathname}${nextHelpSearch(window.location.search, updates)}`;

  if (mode === "push") {
    window.history.pushState(null, "", url);
  } else {
    window.history.replaceState(null, "", url);
  }
}

type HelpLinkProps = {
  params: HelpUrlParams;
  back: string | null;
  className?: string;
  children: ReactNode;
};

export function HelpLink({ params, back, className, children }: HelpLinkProps) {
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    writeHelpUrl(params, "push");
    window.scrollTo({ top: 0 });
  };

  return (
    <Link
      href={helpHref({ back, ...params })}
      prefetch={false}
      onClick={open}
      className={className}
    >
      {children}
    </Link>
  );
}
