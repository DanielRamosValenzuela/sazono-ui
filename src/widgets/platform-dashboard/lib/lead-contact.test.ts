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

  it("drops an international 00 prefix", () => {
    expect(whatsappUrl("0056 9 1234 5678")).toBe("https://wa.me/56912345678");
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
