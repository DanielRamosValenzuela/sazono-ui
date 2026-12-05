import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type { BranchPulseTopic } from "@/shared/types/staff-alerts";

export const PULSE_MIN_GAP_MS = 3000;
export const PULSE_JITTER_MIN_MS = 200;
export const PULSE_JITTER_MAX_MS = 600;

const TOPIC_QUERY_KEYS: Record<BranchPulseTopic, QueryKey[]> = {
  kitchen: [["kitchen", "tickets"]],
  floor: [
    ["floor", "tables"],
    ["floor", "counter-sessions"],
    ["floor", "current-session"],
    ["orders", "branch-ready-summary"],
    ["orders", "session"],
    ["billing", "open-bills"],
  ],
  alerts: [["staff-alerts"]],
};

const KITCHEN_MUTATION_KEY = ["kitchen", "update-status"];

export type PulseApplier = {
  push: (topics: readonly BranchPulseTopic[]) => void;
};

function createPulseApplier(queryClient: QueryClient): PulseApplier {
  const lastApplied = new Map<BranchPulseTopic, number>();
  const timers = new Map<BranchPulseTopic, number>();

  const apply = (topic: BranchPulseTopic) => {
    timers.delete(topic);

    if (
      topic === "kitchen" &&
      queryClient.isMutating({ mutationKey: KITCHEN_MUTATION_KEY }) > 0
    ) {
      return;
    }

    lastApplied.set(topic, Date.now());

    for (const queryKey of TOPIC_QUERY_KEYS[topic]) {
      void queryClient.invalidateQueries({ queryKey, type: "active" });
    }
  };

  return {
    push(topics) {
      for (const topic of topics) {
        if (timers.has(topic) || !(topic in TOPIC_QUERY_KEYS)) {
          continue;
        }

        const jitter =
          PULSE_JITTER_MIN_MS +
          Math.random() * (PULSE_JITTER_MAX_MS - PULSE_JITTER_MIN_MS);
        const sinceLast = Date.now() - (lastApplied.get(topic) ?? 0);
        const delay = Math.max(jitter, PULSE_MIN_GAP_MS - sinceLast);

        timers.set(
          topic,
          window.setTimeout(() => apply(topic), delay)
        );
      }
    },
  };
}

const appliers = new WeakMap<QueryClient, PulseApplier>();

export function getPulseApplier(queryClient: QueryClient): PulseApplier {
  let applier = appliers.get(queryClient);

  if (!applier) {
    applier = createPulseApplier(queryClient);
    appliers.set(queryClient, applier);
  }

  return applier;
}
