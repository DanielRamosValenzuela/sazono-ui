import { describe, expect, it } from "vitest";
import type { CashSession } from "@/shared/types/cash";
import { openSessionsFirst } from "./cash-helpers";

function session(id: string, status: CashSession["status"]) {
  return { id, status } as CashSession;
}

describe("openSessionsFirst", () => {
  it("puts open registers before closed ones and keeps the order inside each group", () => {
    const sessions = [
      session("closed-new", "CLOSED"),
      session("open-a", "OPEN"),
      session("closed-old", "CLOSED"),
      session("open-b", "OPEN"),
    ];

    expect(openSessionsFirst(sessions).map((item) => item.id)).toEqual([
      "open-a",
      "open-b",
      "closed-new",
      "closed-old",
    ]);
  });

  it("does not mutate the list it receives", () => {
    const sessions = [session("closed", "CLOSED"), session("open", "OPEN")];

    openSessionsFirst(sessions);

    expect(sessions.map((item) => item.id)).toEqual(["closed", "open"]);
  });
});
