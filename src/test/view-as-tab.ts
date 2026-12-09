import { vi } from "vitest";
import {
  VIEW_AS_HANDOFF_PREFIX,
  VIEW_AS_META_KEY,
  type ViewAsHandoff,
  type ViewAsMeta,
} from "@/shared/lib/view-as";

export const SESSION_ID = "11111111-1111-4111-8111-111111111111";

export function futureIso(minutes: number) {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

export function handoff(overrides: Partial<ViewAsHandoff> = {}): ViewAsHandoff {
  return {
    sessionId: SESSION_ID,
    accessToken: "support-token",
    expiresAt: futureIso(30),
    restaurant: { id: "rest-1", name: "Café Central", slug: "cafe-central" },
    operatorFirstName: "Lucía",
    ...overrides,
  };
}

export function stubLocation(search: string) {
  const replaceState = vi.fn();
  vi.stubGlobal("location", {
    href: `http://localhost/es/admin${search}`,
    search,
    pathname: "/es/admin",
    hash: "",
  });
  vi.stubGlobal("history", { state: null, replaceState });

  return replaceState;
}

export function storeHandoff(value: ViewAsHandoff = handoff()) {
  window.localStorage.setItem(
    `${VIEW_AS_HANDOFF_PREFIX}${value.sessionId}`,
    JSON.stringify(value)
  );

  return value;
}

export function enterViewAsTab(overrides: Partial<ViewAsMeta> = {}) {
  const value = handoff();
  const meta: ViewAsMeta = {
    sessionId: value.sessionId,
    expiresAt: value.expiresAt,
    restaurant: value.restaurant,
    operatorFirstName: value.operatorFirstName,
    startedAt: new Date().toISOString(),
    endedAt: null,
    endReason: null,
    ...overrides,
  };
  window.sessionStorage.setItem(VIEW_AS_META_KEY, JSON.stringify(meta));
  vi.resetModules();

  return meta;
}
