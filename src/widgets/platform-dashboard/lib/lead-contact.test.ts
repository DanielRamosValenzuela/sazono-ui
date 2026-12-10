import { describe, expect, it } from "vitest";
import { mailtoUrl, telUrl, whatsappUrl } from "./lead-contact";

describe("whatsappUrl", () => {
  it("keeps digits only", () => {
    expect(whatsappUrl("+56 9 1234-5678")).toBe("https://wa.me/56912345678");
    expect(whatsappUrl("(+1) 415 555 0100")).toBe("https://wa.me/14155550100");
  });

  it("adds the Chilean country code to local mobile numbers", () => {
    expect(whatsappUrl("9 1234 5678")).toBe("https://wa.me/56912345678");
  });

  it("adds the Chilean country code to local landlines with area code", () => {
    expect(whatsappUrl("(2) 2345 6789")).toBe("https://wa.me/56223456789");
    expect(whatsappUrl("41 234 5678")).toBe("https://wa.me/56412345678");
  });

  it("never adds a country code to a number that already has a plus", () => {
    expect(whatsappUrl("+299 123 456")).toBe("https://wa.me/299123456");
  });

  it("drops an international 00 prefix", () => {
    expect(whatsappUrl("0056 9 1234 5678")).toBe("https://wa.me/56912345678");
  });

  it("gives the same link for every way the backend can store the same number", () => {
    for (const phone of [
      "+56 9 1234 5678",
      "9 1234-5678",
      "56912345678",
      "(9) 1234-5678",
      "+56912345678",
    ]) {
      expect(whatsappUrl(phone), phone).toBe("https://wa.me/56912345678");
    }

    expect(whatsappUrl("+14155550132")).toBe("https://wa.me/14155550132");
  });

  it("returns null when there are not enough digits", () => {
    expect(whatsappUrl("abc")).toBeNull();
    expect(whatsappUrl("123")).toBeNull();
    expect(whatsappUrl(null)).toBeNull();
    expect(whatsappUrl(undefined)).toBeNull();
  });
});

describe("telUrl", () => {
  it("keeps the leading plus and digits", () => {
    expect(telUrl("+56 9 1234 5678")).toBe("tel:+56912345678");
  });

  it("dials the stored canonical value as is", () => {
    expect(telUrl("+56912345678")).toBe("tel:+56912345678");
    expect(telUrl("+14155550132")).toBe("tel:+14155550132");
    expect(telUrl("23456789")).toBe("tel:23456789");
  });

  it("returns null for empty values", () => {
    expect(telUrl("")).toBeNull();
    expect(telUrl(null)).toBeNull();
    expect(telUrl("+")).toBeNull();
  });
});

describe("mailtoUrl", () => {
  it("trims the address", () => {
    expect(mailtoUrl(" ana@example.com ")).toBe("mailto:ana@example.com");
  });
});
