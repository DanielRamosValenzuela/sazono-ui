import {
  adoptViewAsMeta,
  getViewAsMeta,
  isText,
  parseJson,
  parseRestaurant,
  VIEW_AS_HANDOFF_PREFIX,
  VIEW_AS_PARAM,
  VIEW_AS_SESSION_KEY,
  type ViewAsHandoff,
  type ViewAsMeta,
} from "./view-as";

export function parseViewAsHandoff(raw: string | null): ViewAsHandoff | null {
  const data = parseJson(raw);
  const restaurant = parseRestaurant(data?.restaurant);

  if (
    !data ||
    !restaurant ||
    !isText(data.sessionId) ||
    !isText(data.accessToken) ||
    !isText(data.expiresAt) ||
    typeof data.operatorFirstName !== "string"
  ) {
    return null;
  }

  return {
    sessionId: data.sessionId,
    accessToken: data.accessToken,
    expiresAt: data.expiresAt,
    restaurant,
    operatorFirstName: data.operatorFirstName,
  };
}

export function stripViewAsParam() {
  try {
    const url = new URL(window.location.href);

    if (!url.searchParams.has(VIEW_AS_PARAM)) {
      return;
    }

    url.searchParams.delete(VIEW_AS_PARAM);
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`
    );
  } catch {
    return;
  }
}

export function consumeViewAsHandoff() {
  if (typeof window === "undefined" || getViewAsMeta()) {
    return;
  }

  try {
    const meta = readHandoffFromLocation();

    if (meta) {
      adoptViewAsMeta(meta);
    }
  } catch {
    return;
  }
}

function readHandoffFromLocation(): ViewAsMeta | null {
  const sessionId = new URLSearchParams(window.location.search).get(
    VIEW_AS_PARAM
  );

  if (!sessionId) {
    return null;
  }

  const key = `${VIEW_AS_HANDOFF_PREFIX}${sessionId}`;
  const raw = window.localStorage.getItem(key);
  window.localStorage.removeItem(key);
  stripViewAsParam();

  const handoff = parseViewAsHandoff(raw);

  if (
    !handoff ||
    handoff.sessionId !== sessionId ||
    !(Date.parse(handoff.expiresAt) > Date.now())
  ) {
    return null;
  }

  window.sessionStorage.setItem(
    VIEW_AS_SESSION_KEY,
    JSON.stringify({
      state: {
        accessToken: handoff.accessToken,
        accessTokenExpiresAt: handoff.expiresAt,
        refreshToken: null,
        user: null,
      },
      version: 0,
    })
  );

  const meta: ViewAsMeta = {
    sessionId: handoff.sessionId,
    expiresAt: handoff.expiresAt,
    restaurant: handoff.restaurant,
    operatorFirstName: handoff.operatorFirstName,
    startedAt: new Date().toISOString(),
    endedAt: null,
    endReason: null,
  };

  return meta;
}

