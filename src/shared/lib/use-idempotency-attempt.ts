import { useCallback, useRef } from "react";

function newKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function useIdempotencyAttempt() {
  const attempt = useRef<{ signature: string; key: string } | null>(null);

  return useCallback((payload: unknown) => {
    const signature = JSON.stringify(payload);

    if (attempt.current?.signature !== signature) {
      attempt.current = { signature, key: newKey() };
    }

    return attempt.current.key;
  }, []);
}
