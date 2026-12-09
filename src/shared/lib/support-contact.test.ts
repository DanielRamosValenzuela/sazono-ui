import { describe, expect, it } from "vitest";
import { toSupportHref } from "./support-contact";

const message = "Restaurante: Café Central\nPantalla: /admin/tables";

describe("toSupportHref", () => {
  it("keeps the plain links when there is no message", () => {
    expect(toSupportHref("ayuda@sazono.cl")).toBe("mailto:ayuda@sazono.cl");
    expect(toSupportHref("+56 9 1234 5678")).toBe("https://wa.me/56912345678");
    expect(toSupportHref("https://sazono.cl/ayuda")).toBe("https://sazono.cl/ayuda");
  });

  it("prefills the mail body", () => {
    expect(toSupportHref("ayuda@sazono.cl", message)).toBe(
      `mailto:ayuda@sazono.cl?body=${encodeURIComponent(message)}`,
    );
  });

  it("prefills the WhatsApp text", () => {
    expect(toSupportHref("+56 9 1234 5678", message)).toBe(
      `https://wa.me/56912345678?text=${encodeURIComponent(message)}`,
    );
  });

  it("leaves a plain https link unchanged even with a message", () => {
    expect(toSupportHref("https://sazono.cl/ayuda", message)).toBe("https://sazono.cl/ayuda");
  });
});
