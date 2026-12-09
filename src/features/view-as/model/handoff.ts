import {
  VIEW_AS_HANDOFF_PREFIX,
  VIEW_AS_PARAM,
  type ViewAsHandoff,
} from "@/shared/lib/view-as";
import { parseViewAsHandoff } from "@/shared/lib/view-as-handoff";

export function viewAsTabPath(locale: string, sessionId: string) {
  return `/${locale}/admin?${VIEW_AS_PARAM}=${encodeURIComponent(sessionId)}`;
}

function purgeStaleHandoffs() {
  const stale: string[] = [];

  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);

    if (key?.startsWith(VIEW_AS_HANDOFF_PREFIX)) {
      const handoff = parseViewAsHandoff(window.localStorage.getItem(key));

      if (!handoff || !(Date.parse(handoff.expiresAt) > Date.now())) {
        stale.push(key);
      }
    }
  }

  stale.forEach((key) => window.localStorage.removeItem(key));
}

export function writeViewAsHandoff(handoff: ViewAsHandoff) {
  purgeStaleHandoffs();
  window.localStorage.setItem(
    `${VIEW_AS_HANDOFF_PREFIX}${handoff.sessionId}`,
    JSON.stringify(handoff)
  );
}

export function removeViewAsHandoff(sessionId: string) {
  window.localStorage.removeItem(`${VIEW_AS_HANDOFF_PREFIX}${sessionId}`);
}

export function openViewAsTab(locale: string, sessionId: string) {
  const opened = window.open(viewAsTabPath(locale, sessionId), "_blank");

  if (!opened) {
    return false;
  }

  opened.opener = null;

  return true;
}
