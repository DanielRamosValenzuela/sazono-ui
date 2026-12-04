import type {
  CounterBoardParams,
  CounterBoardResponse,
  CounterSessionListItem,
} from "@/shared/types/floor";

const FOOD_PENDING_READINESS = [
  "WAITING",
  "PREPARING",
  "PARTIALLY_READY",
  "READY",
];

function openedAtMillis(item: CounterSessionListItem) {
  return new Date(item.openedAt).getTime();
}

function compareAsc(
  left: CounterSessionListItem,
  right: CounterSessionListItem,
) {
  return (
    openedAtMillis(left) - openedAtMillis(right) ||
    left.tableSessionId.localeCompare(right.tableSessionId)
  );
}

function compareDesc(
  left: CounterSessionListItem,
  right: CounterSessionListItem,
) {
  return compareAsc(right, left);
}

function isDone(item: CounterSessionListItem) {
  return item.readiness === "DELIVERED" && Number(item.bill.remaining) <= 0;
}

export function buildCounterBoard(
  items: CounterSessionListItem[],
  params: Pick<CounterBoardParams, "q" | "section" | "limit" | "doneLimit">,
): CounterBoardResponse {
  const term = params.q.trim().replace(/^#/, "").toLowerCase();
  const matching = term
    ? items.filter(
        (item) =>
          String(item.ticketNumber).includes(term) ||
          (item.customerLabel ?? "").toLowerCase().includes(term),
      )
    : items;
  const ready = matching
    .filter((item) => item.readiness === "READY")
    .sort(compareAsc);
  const done = matching.filter(isDone).sort(compareDesc);
  const active = matching
    .filter((item) => item.readiness !== "READY" && !isDone(item))
    .sort(compareAsc);
  const only = params.section;

  return {
    totalOpen: items.length,
    foodPending: items.filter((item) =>
      FOOD_PENDING_READINESS.includes(item.readiness),
    ).length,
    counts: {
      total: ready.length + active.length + done.length,
      ready: ready.length,
      active: active.length,
      done: done.length,
    },
    sections: {
      ready: !only || only === "ready" ? ready.slice(0, params.limit) : [],
      active: !only || only === "active" ? active.slice(0, params.limit) : [],
      done: !only || only === "done" ? done.slice(0, params.doneLimit) : [],
    },
  };
}
