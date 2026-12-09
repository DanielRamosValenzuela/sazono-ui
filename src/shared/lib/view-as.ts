import type { ViewAsInfo } from "@/shared/types/auth";

export const VIEW_AS_PARAM = "viewAs";
export const VIEW_AS_HANDOFF_PREFIX = "sazono-view-as-handoff:";
export const VIEW_AS_SESSION_KEY = "sazono-view-as-session";
export const VIEW_AS_META_KEY = "sazono-view-as-meta";
export const VIEW_AS_END_PATH = "/support-sessions/current/end";

export type ViewAsRestaurant = {
  id: string;
  name: string;
  slug: string;
};

export type ViewAsHandoff = {
  sessionId: string;
  accessToken: string;
  expiresAt: string;
  restaurant: ViewAsRestaurant;
  operatorFirstName: string;
};

export type ViewAsEndReason = "exited" | "expired" | "ended";

export type ViewAsMeta = {
  sessionId: string;
  expiresAt: string;
  restaurant: ViewAsRestaurant;
  operatorFirstName: string;
  startedAt: string;
  endedAt: string | null;
  endReason: ViewAsEndReason | null;
};

let current: ViewAsMeta | null | undefined;
let flagged: boolean | undefined;
const listeners = new Set<() => void>();

export function isText(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

export function parseJson(raw: string | null): Record<string, unknown> | null {
  if (!raw) {
    return null;
  }

  try {
    const value: unknown = JSON.parse(raw);

    return typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function parseRestaurant(value: unknown): ViewAsRestaurant | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const { id, name, slug } = value as Record<string, unknown>;

  return isText(id) && isText(name) && isText(slug) ? { id, name, slug } : null;
}

function parseMeta(raw: string | null): ViewAsMeta | null {
  const data = parseJson(raw);
  const restaurant = parseRestaurant(data?.restaurant);

  if (
    !data ||
    !restaurant ||
    !isText(data.sessionId) ||
    !isText(data.expiresAt) ||
    !isText(data.startedAt) ||
    typeof data.operatorFirstName !== "string"
  ) {
    return null;
  }

  return {
    sessionId: data.sessionId,
    expiresAt: data.expiresAt,
    restaurant,
    operatorFirstName: data.operatorFirstName,
    startedAt: data.startedAt,
    endedAt: isText(data.endedAt) ? data.endedAt : null,
    endReason:
      data.endReason === "exited" ||
      data.endReason === "expired" ||
      data.endReason === "ended"
        ? data.endReason
        : null,
  };
}

export function adoptViewAsMeta(meta: ViewAsMeta) {
  current = meta;
  persistMeta(meta);
  listeners.forEach((listener) => listener());
}

function persistMeta(meta: ViewAsMeta) {
  try {
    window.sessionStorage.setItem(VIEW_AS_META_KEY, JSON.stringify(meta));
  } catch {
    return;
  }
}

function resolveMeta(): ViewAsMeta | null {
  if (current !== undefined) {
    return current;
  }

  if (typeof window === "undefined") {
    return null;
  }

  try {
    current = parseMeta(window.sessionStorage.getItem(VIEW_AS_META_KEY));
  } catch {
    current = null;
  }

  return current;
}

export function getViewAsMeta() {
  return resolveMeta();
}

export function isViewAsTab() {
  if (current) {
    return true;
  }

  if (typeof window === "undefined") {
    return false;
  }

  if (flagged === undefined) {
    try {
      flagged = window.sessionStorage.getItem(VIEW_AS_META_KEY) !== null;
    } catch {
      flagged = false;
    }
  }

  return flagged;
}

export function subscribeViewAs(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function markViewAsEnded(reason: ViewAsEndReason) {
  const meta = resolveMeta();

  if (!meta || meta.endedAt) {
    return;
  }

  current = { ...meta, endedAt: new Date().toISOString(), endReason: reason };
  persistMeta(current);
  listeners.forEach((listener) => listener());
}

export function viewAsInfoFromMeta(meta: ViewAsMeta | null): ViewAsInfo | undefined {
  return meta && !meta.endedAt
    ? {
        sessionId: meta.sessionId,
        restaurantName: meta.restaurant.name,
        operatorFirstName: meta.operatorFirstName,
        expiresAt: meta.expiresAt,
        readOnly: true,
      }
    : undefined;
}

export function viewAsDurationMinutes(meta: ViewAsMeta) {
  const startMs = Date.parse(meta.startedAt);
  const endMs = Math.min(
    meta.endedAt ? Date.parse(meta.endedAt) : Date.now(),
    Date.parse(meta.expiresAt)
  );

  const minutes = Math.round((endMs - startMs) / 60_000);

  return Number.isFinite(minutes) ? Math.max(1, minutes) : 1;
}
