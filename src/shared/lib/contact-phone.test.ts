import { describe, expect, it } from "vitest";
import { isValidContactPhone } from "./contact-phone";

describe("isValidContactPhone", () => {
  it("accepts what the backend accepts", () => {
    for (const phone of [
      "+56 9 1234 5678",
      "9 1234-5678",
      "56912345678",
      "(9) 1234-5678",
      "(2) 2345 6789",
      "+1 (415) 555-0132",
      "2345 6789",
      "123456",
    ]) {
      expect(isValidContactPhone(phone), phone).toBe(true);
    }
  });

  it("treats an empty value as valid because the field is optional", () => {
    expect(isValidContactPhone("")).toBe(true);
    expect(isValidContactPhone("   ")).toBe(true);
  });

  it("rejects what the backend rejects", () => {
    for (const phone of [
      "---",
      "()()()",
      "abc",
      "12345",
      "+56 9 1234 5678 ext 2",
      "56-9-1234-5678#",
      "1".repeat(31),
    ]) {
      expect(isValidContactPhone(phone), phone).toBe(false);
    }
  });
});
