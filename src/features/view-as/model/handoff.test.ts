import { describe, expect, it, vi } from "vitest";
import { futureIso, handoff, SESSION_ID } from "@/test/view-as-tab";
import { VIEW_AS_HANDOFF_PREFIX } from "@/shared/lib/view-as";
import {
  openViewAsTab,
  removeViewAsHandoff,
  viewAsTabPath,
  writeViewAsHandoff,
} from "./handoff";

const OTHER_ID = "22222222-2222-4222-8222-222222222222";

function keyOf(sessionId: string) {
  return `${VIEW_AS_HANDOFF_PREFIX}${sessionId}`;
}

describe("view-as handoff writer", () => {
  it("builds the new-tab path with the locale and an encoded session id", () => {
    expect(viewAsTabPath("en", SESSION_ID)).toBe(`/en/admin?viewAs=${SESSION_ID}`);
    expect(viewAsTabPath("es", "a b&c")).toBe("/es/admin?viewAs=a%20b%26c");
  });

  it("stores the handoff under its session id and removes it again", () => {
    writeViewAsHandoff(handoff());

    expect(JSON.parse(window.localStorage.getItem(keyOf(SESSION_ID)) ?? "null")).toMatchObject({
      sessionId: SESSION_ID,
      accessToken: "support-token",
    });

    removeViewAsHandoff(SESSION_ID);

    expect(window.localStorage.getItem(keyOf(SESSION_ID))).toBeNull();
  });

  it("purges expired and malformed handoffs when writing a new one but keeps live ones and unrelated keys", () => {
    window.localStorage.setItem(
      keyOf("expired"),
      JSON.stringify(handoff({ sessionId: "expired", expiresAt: new Date(Date.now() - 1000).toISOString() }))
    );
    window.localStorage.setItem(keyOf("broken"), "{nope");
    window.localStorage.setItem(
      keyOf(OTHER_ID),
      JSON.stringify(handoff({ sessionId: OTHER_ID, expiresAt: futureIso(10) }))
    );
    window.localStorage.setItem("sazono-admin-session", "platform");

    writeViewAsHandoff(handoff());

    expect(window.localStorage.getItem(keyOf("expired"))).toBeNull();
    expect(window.localStorage.getItem(keyOf("broken"))).toBeNull();
    expect(window.localStorage.getItem(keyOf(OTHER_ID))).not.toBeNull();
    expect(window.localStorage.getItem(keyOf(SESSION_ID))).not.toBeNull();
    expect(window.localStorage.getItem("sazono-admin-session")).toBe("platform");
  });
});

describe("opening the view-as tab", () => {
  it("opens a new tab, drops the opener and reports success", () => {
    const opened = { opener: {} as unknown };
    const open = vi.fn(() => opened);
    vi.stubGlobal("open", open);

    expect(openViewAsTab("es", SESSION_ID)).toBe(true);
    expect(open).toHaveBeenCalledWith(`/es/admin?viewAs=${SESSION_ID}`, "_blank");
    expect(opened.opener).toBeNull();
  });

  it("reports a blocked popup so the dialog can offer the fallback button", () => {
    vi.stubGlobal("open", vi.fn(() => null));

    expect(openViewAsTab("es", SESSION_ID)).toBe(false);
  });
});
