import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { isPushSoundEnabled } from "@/features/push-notifications/model/device-token-registry";
import { playChime, unlockChime } from "@/shared/lib/chime";
import type { StationTicket } from "@/shared/types/kitchen";

const HIGHLIGHT_MS = 10_000;
const VIBRATION_PATTERN = [200, 100, 200];

type AlertState = {
  newIds: string[];
  unseenCount: number;
  soundBlocked: boolean;
};

const EMPTY_STATE: AlertState = {
  newIds: [],
  unseenCount: 0,
  soundBlocked: false,
};

function createAlertStore() {
  let state = EMPTY_STATE;
  let seen = new Set<string>();
  let initialized = false;
  let key = "";
  const timers = new Set<number>();
  const listeners = new Set<() => void>();

  const update = (patch: Partial<AlertState>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    ingest(tickets: StationTicket[], resetKey: string) {
      if (key !== resetKey) {
        key = resetKey;
        seen = new Set();
        initialized = false;
      }

      const fresh = tickets.filter(
        (ticket) => !seen.has(ticket.stationTicketId),
      );

      for (const ticket of fresh) {
        seen.add(ticket.stationTicketId);
      }

      if (!initialized) {
        initialized = true;
        return;
      }

      const arrivals = fresh
        .filter((ticket) => ticket.status === "PENDING")
        .map((ticket) => ticket.stationTicketId);

      if (arrivals.length === 0) {
        return;
      }

      const blocked = isPushSoundEnabled() && !playChime();

      navigator.vibrate?.(VIBRATION_PATTERN);
      update({
        newIds: [...state.newIds, ...arrivals],
        unseenCount: document.hidden
          ? state.unseenCount + arrivals.length
          : state.unseenCount,
        soundBlocked: blocked || state.soundBlocked,
      });

      const timer = window.setTimeout(() => {
        timers.delete(timer);
        update({ newIds: state.newIds.filter((id) => !arrivals.includes(id)) });
      }, HIGHLIGHT_MS);

      timers.add(timer);
    },
    clearUnseen() {
      if (state.unseenCount > 0) {
        update({ unseenCount: 0 });
      }
    },
    clearBlocked() {
      if (state.soundBlocked) {
        update({ soundBlocked: false });
      }
    },
    dispose() {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    },
  };
}

type Options = {
  tickets: StationTicket[];
  hasData: boolean;
  resetKey: string;
};

export function useNewTicketAlert({ tickets, hasData, resetKey }: Options) {
  const [store] = useState(createAlertStore);
  const { newIds, unseenCount, soundBlocked } = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => EMPTY_STATE,
  );

  useEffect(() => {
    if (hasData) {
      store.ingest(tickets, resetKey);
    }
  }, [store, tickets, hasData, resetKey]);

  useEffect(() => {
    const unlock = () => {
      void unlockChime().then((ready) => {
        if (ready) {
          store.clearBlocked();
        }
      });
    };
    const onVisible = () => {
      if (!document.hidden) {
        store.clearUnseen();
      }
    };

    document.addEventListener("pointerdown", unlock, { once: true });
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("visibilitychange", onVisible);
      store.dispose();
    };
  }, [store]);

  useEffect(() => {
    if (unseenCount === 0) {
      return;
    }

    const baseTitle = document.title;
    document.title = `(${unseenCount}) ${baseTitle}`;

    return () => {
      document.title = baseTitle;
    };
  }, [unseenCount]);

  const unlock = useCallback(async () => {
    if (await unlockChime()) {
      store.clearBlocked();
    }
  }, [store]);

  return { newIds, unseenCount, soundBlocked, unlock };
}
