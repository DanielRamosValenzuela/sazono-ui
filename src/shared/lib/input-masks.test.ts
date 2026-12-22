import { describe, expect, it } from "vitest";
import {
  displayPhone,
  formatPhone,
  formatRut,
  maskInput,
  maxPhoneDigits,
  withDialCode,
} from "./input-masks";

describe("formatRut", () => {
  it.each([
    ["7", "7"],
    ["770727456", "77.072.745-6"],
    ["77.072.745-6", "77.072.745-6"],
    ["1234567k", "1.234.567-K"],
    ["77072745699999", "77.072.745-6"],
    [" 77.072.745 - 6", "77.072.745-6"],
    ["", ""],
  ])("formats %s as %s", (raw, expected) => {
    expect(formatRut(raw)).toBe(expected);
  });
});

describe("formatPhone", () => {
  it.each([
    ["+56912345678", "CL", "+56 9 1234 5678"],
    ["912345678", "CL", "9 1234 5678"],
    ["56912345678", "CL", "+56 9 1234 5678"],
    ["+52 1 55 1234 5678", "MX", "+52 15 5123 4567 8"],
    ["09 1234 5678", "CL", "0912345678"],
    ["+51 987654321", "CL", "+51 987 654 321"],
    ["+598 94123456", "UY", "+598 94 123 456"],
    ["+49 30 1234567", "ZZ", "+49301234567"],
    ["abc", "CL", ""],
    ["+", "CL", "+"],
  ])("formats %s in %s as %s", (raw, country, expected) => {
    expect(formatPhone(raw, country)).toBe(expected);
  });

  it("never drops digits when the country is unknown", () => {
    expect(formatPhone("3012345678")).toBe("3012345678");
    expect(displayPhone("+56912345678")).toBe("+56 9 1234 5678");
    expect(displayPhone("(09) 1234 5678 90")).toBe("0912345678 90".replace(" ", ""));
  });

  it("caps the digits that can be typed", () => {
    expect(maxPhoneDigits("+56 9", "CL")).toBe(11);
    expect(maxPhoneDigits("9 1234", "CL")).toBe(9);
    expect(maxPhoneDigits("3012", undefined)).toBe(15);
  });

  it("adds the dial code only to a complete local number", () => {
    expect(withDialCode("9 1234 5678", "CL")).toBe("+56 9 1234 5678");
    expect(withDialCode("9 1234", "CL")).toBe("9 1234");
    expect(withDialCode("+51 987 654 321", "CL")).toBe("+51 987 654 321");
  });
});

describe("maskInput", () => {
  const fakeInput = (value: string, caret = value.length) => {
    const input = {
      value,
      selectionStart: caret,
      setSelectionRange: (start: number) => {
        input.selectionStart = start;
      },
    };

    return input;
  };

  it("keeps the caret after the typed digit", () => {
    const input = fakeInput("770727456", 3);

    maskInput(input as unknown as HTMLInputElement, formatRut);

    expect(input.value).toBe("77.072.745-6");
    expect(input.selectionStart).toBe(4);
  });

  it("undoes a typed character that overflows", () => {
    const input = fakeInput("77.9072.745-6", 4);

    maskInput(input as unknown as HTMLInputElement, formatRut, () => true);

    expect(input.value).toBe("77.072.745-6");
  });
});
