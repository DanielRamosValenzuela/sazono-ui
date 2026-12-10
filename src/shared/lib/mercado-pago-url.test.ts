import { describe, expect, it } from "vitest";
import { safeMercadoPagoUrl } from "./mercado-pago-url";

describe("safeMercadoPagoUrl", () => {
  it("accepts https urls on the allowed domains and their subdomains", () => {
    for (const value of [
      "https://auth.mercadopago.cl/authorization?client_id=1&state=abc",
      "https://auth.mercadopago.com/authorization?client_id=1",
      "https://mercadopago.com/x",
      "https://sandbox.auth.mercadopago.com/x",
      "https://auth.mercadolibre.cl/authorization",
      "https://auth.mercadolibre.com/authorization",
      "https://MERCADOPAGO.CL/x",
    ]) {
      expect(safeMercadoPagoUrl(value), value).not.toBeNull();
    }
  });

  it("returns the normalized href", () => {
    expect(safeMercadoPagoUrl("https://AUTH.mercadopago.cl/a b")).toBe(
      "https://auth.mercadopago.cl/a%20b"
    );
  });

  it("rejects http and other schemes", () => {
    for (const value of [
      "http://auth.mercadopago.cl/authorization",
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "ftp://auth.mercadopago.cl/x",
      "//auth.mercadopago.cl/x",
    ]) {
      expect(safeMercadoPagoUrl(value), value).toBeNull();
    }
  });

  it("rejects look-alike and foreign hosts", () => {
    for (const value of [
      "https://evil.com/authorization",
      "https://evilmercadopago.com/x",
      "https://mercadopago.com.evil.com/x",
      "https://mercadopago.cl.evil.com/x",
      "https://auth.mercadopago.cl@evil.com/x",
      "https://evil.com/?u=https://auth.mercadopago.cl",
      "https://evil.com#.mercadopago.cl",
      "https://mercadopago.xyz/x",
      "https://mercadopago.com./x",
      "https://xn--mercadopago-9jb.com/x",
    ]) {
      expect(safeMercadoPagoUrl(value), value).toBeNull();
    }
  });

  it("rejects credentials and non-default ports", () => {
    expect(safeMercadoPagoUrl("https://user:pass@auth.mercadopago.cl/x")).toBeNull();
    expect(safeMercadoPagoUrl("https://user@auth.mercadopago.cl/x")).toBeNull();
    expect(safeMercadoPagoUrl("https://auth.mercadopago.cl:8443/x")).toBeNull();
  });

  it("rejects empty and malformed values", () => {
    expect(safeMercadoPagoUrl("")).toBeNull();
    expect(safeMercadoPagoUrl("   ")).toBeNull();
    expect(safeMercadoPagoUrl(null)).toBeNull();
    expect(safeMercadoPagoUrl(undefined)).toBeNull();
    expect(safeMercadoPagoUrl("not a url")).toBeNull();
  });
});
