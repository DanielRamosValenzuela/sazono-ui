import { describe, expect, it } from "vitest";
import { formatAppDateTime, formatMoney, intlNumberLocale } from "./format";

describe("formatMoney", () => {
  it("formats CLP without decimals and with dot thousands", () => {
    expect(formatMoney(1990)).toBe("$1.990");
    expect(formatMoney("12990.00")).toBe("$12.990");
    expect(formatMoney(0)).toBe("$0");
  });

  it("keeps the sign in front of the symbol", () => {
    expect(formatMoney(-1500)).toBe("-$1.500");
  });

  it("does not render a negative zero", () => {
    expect(formatMoney(-0.4)).toBe("$0");
  });

  it("rounds fractions to whole pesos", () => {
    expect(formatMoney(1990.6)).toBe("$1.991");
  });

  it("uses the locale of the currency unless one is given", () => {
    expect(formatMoney(1500, "USD")).toBe("$1,500");
    expect(formatMoney(1990, "CLP", "es-CL")).toBe("$1.990");
  });
});

describe("intlNumberLocale", () => {
  it("maps app locales to Intl locales", () => {
    expect(intlNumberLocale("es")).toBe("es-CL");
    expect(intlNumberLocale("en")).toBe("en-US");
  });
});

describe("formatAppDateTime", () => {
  it("renders in the Santiago time zone", () => {
    const text = formatAppDateTime("2026-01-15T03:30:00Z", "es-CL", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });

    expect(text).toBe("00:30");
  });
});
