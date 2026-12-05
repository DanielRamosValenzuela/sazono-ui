import type { QueryClient } from "@tanstack/react-query";

const BILL_SETTLED_KEYS = [
  ["floor", "tables"],
  ["floor", "current-session"],
  ["floor", "counter-sessions"],
  ["billing", "current-bill"],
  ["billing", "open-bills"],
  ["orders", "branch-ready-summary"],
] as const;

export function invalidateBillSettled(queryClient: QueryClient) {
  return Promise.all(
    BILL_SETTLED_KEYS.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey: [...queryKey] }),
    ),
  );
}
