"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import type { InfoTipProps } from "./info-tip";
import { infoTipTriggerClass } from "./info-tip-trigger";

const loadInfoTip = () => import("./info-tip").then((module) => module.InfoTip);

function prefetch() {
  loadInfoTip().catch(() => undefined);
}

export function LazyInfoTip(props: InfoTipProps) {
  const [Loaded, setLoaded] = useState<Awaited<ReturnType<typeof loadInfoTip>> | null>(null);

  if (Loaded) {
    return <Loaded {...props} defaultOpen />;
  }

  return (
    <button
      type="button"
      aria-label={props.label}
      aria-haspopup="dialog"
      aria-expanded="false"
      className={infoTipTriggerClass(props.className)}
      onPointerEnter={prefetch}
      onFocus={prefetch}
      onClick={() => {
        loadInfoTip()
          .then((component) => setLoaded(() => component))
          .catch(() => undefined);
      }}
    >
      <Info className="size-4" aria-hidden />
    </button>
  );
}
