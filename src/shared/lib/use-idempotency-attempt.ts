import { useState } from "react";
import { newIdempotencyKey } from "@/shared/lib/idempotency";

export function useIdempotencyAttempt() {
  const [getKey] = useState(() => {
    let attempt: { signature: string; key: string } | null = null;

    const get = (payload: unknown) => {
      const signature = JSON.stringify(payload);

      if (attempt?.signature !== signature) {
        attempt = { signature, key: newIdempotencyKey() };
      }

      return attempt.key;
    };

    get.reset = () => {
      attempt = null;
    };

    return get;
  });

  return getKey;
}
