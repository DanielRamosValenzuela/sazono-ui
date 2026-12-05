"use client";

import { useEffect, useState } from "react";

export function formatCountdown(totalSeconds: number) {
  const seconds = Math.max(0, Math.ceil(totalSeconds));

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function useCountdown(until: number | null | undefined) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!until) {
      return;
    }

    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);

    return () => window.clearInterval(id);
  }, [until]);

  const remainingSeconds = until
    ? Math.max(0, Math.ceil((until - now) / 1000))
    : 0;

  return {
    remainingSeconds,
    isActive: remainingSeconds > 0,
    label: formatCountdown(remainingSeconds),
  };
}
