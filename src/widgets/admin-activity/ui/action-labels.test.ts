import { describe, expect, it } from "vitest";
import en from "../../../../messages/en.json";
import es from "../../../../messages/es.json";

const AUDIT_ACTIONS_ADDED_BY_THE_BACKEND = [
  "TABLE_ZONE_STAFF_CHANGED",
  "PREPARATION_STATION_CREATED",
  "PREPARATION_STATION_UPDATED",
  "MENU_ITEM_DELETED",
  "ORDER_CANCELLED",
  "PLATFORM_STAFF_PASSWORD_RESET",
  "STAFF_PASSWORD_CHANGED",
] as const;

describe("activity log action labels", () => {
  it("has a plain-language label for every audit action the backend writes", () => {
    for (const messages of [es, en]) {
      const labels: Record<string, string> = messages.AdminActivity.actions;

      for (const action of AUDIT_ACTIONS_ADDED_BY_THE_BACKEND) {
        expect(labels[action], action).toBeTruthy();
        expect(labels[action], action).not.toBe(action);
      }
    }
  });
});
