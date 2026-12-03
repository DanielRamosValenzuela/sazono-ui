"use client";

import { useEffect, useRef } from "react";

type OverlayEntry = { close: () => void; href: string };

const overlayStack: OverlayEntry[] = [];
let listening = false;
let ignoredPops = 0;
let pendingBack = 0;
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function handlePopState() {
  if (ignoredPops > 0) {
    ignoredPops -= 1;
    return;
  }
  overlayStack.pop()?.close();
}

function flushBack() {
  flushTimer = null;
  if (pendingBack === 0) {
    return;
  }
  const steps = pendingBack;
  pendingBack = 0;
  ignoredPops += 1;
  window.history.go(-steps);
}

export function useHistoryOverlay(open: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const entry: OverlayEntry = { close: () => onCloseRef.current(), href: "" };
    let pushed = false;

    const timer = setTimeout(() => {
      if (!listening) {
        window.addEventListener("popstate", handlePopState);
        listening = true;
      }
      window.history.pushState(null, "");
      entry.href = window.location.href;
      overlayStack.push(entry);
      pushed = true;
    }, 0);

    return () => {
      clearTimeout(timer);
      if (!pushed) {
        return;
      }
      const index = overlayStack.indexOf(entry);
      if (index === -1) {
        return;
      }
      overlayStack.splice(index, 1);
      if (window.location.href !== entry.href) {
        return;
      }
      pendingBack += 1;
      if (flushTimer === null) {
        flushTimer = setTimeout(flushBack, 0);
      }
    };
  }, [open]);
}
