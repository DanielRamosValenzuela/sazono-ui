import { COUNTRIES, countryConfig } from "@/shared/lib/countries";

export const TAX_ID_MAX_LENGTH = 20;
export const RUT_MAX_CHARS = 9;

const E164_MAX_DIGITS = 15;
const SIGNIFICANT = /[0-9a-z+]/i;

export function formatRut(raw: string) {
  const clean = raw
    .toUpperCase()
    .replace(/[^0-9K]/g, "")
    .slice(0, RUT_MAX_CHARS);
  const body = clean.slice(0, -1).replace(/K/g, "");
  const check = clean.slice(-1);

  if (clean.length < 2 || body === "") {
    return clean.replace(/K/g, "");
  }

  return `${body.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}-${check}`;
}

function groupDigits(digits: string, groups: number[]) {
  const parts: string[] = [];
  let start = 0;

  for (const size of groups) {
    if (start >= digits.length) {
      break;
    }

    parts.push(digits.slice(start, start + size));
    start += size;
  }

  if (start < digits.length) {
    parts.push(digits.slice(start));
  }

  return parts.join(" ");
}

const nationalLength = (groups: number[]) =>
  groups.reduce((total, size) => total + size, 0);

function parsePhone(raw: string, country?: string) {
  const digits = raw.replace(/\D/g, "");
  const local = countryConfig(country);
  const localLength = nationalLength(local.phoneGroups);
  const international =
    raw.trimStart().startsWith("+") ||
    (local.dialCode !== "" &&
      digits.length > localLength &&
      digits.startsWith(local.dialCode));
  const match = international
    ? Object.values(COUNTRIES)
        .filter(({ dialCode }) => dialCode !== "" && digits.startsWith(dialCode))
        .sort((a, b) => b.dialCode.length - a.dialCode.length)[0]
    : undefined;

  return { digits, local, localLength, international, match };
}

export function maxPhoneDigits(raw: string, country?: string) {
  const { localLength, international, match } = parsePhone(raw, country);

  if (match) {
    return match.dialCode.length + nationalLength(match.phoneGroups);
  }

  return !international && country && localLength
    ? localLength
    : E164_MAX_DIGITS;
}

export function formatPhone(raw: string, country?: string) {
  const { digits, local, localLength, international, match } = parsePhone(
    raw,
    country
  );

  if (!international) {
    return digits.length <= localLength
      ? groupDigits(digits, local.phoneGroups)
      : digits;
  }

  if (!match) {
    return `+${digits}`;
  }

  const national = digits.slice(match.dialCode.length);

  return national
    ? `+${match.dialCode} ${groupDigits(national, match.phoneGroups)}`
    : `+${match.dialCode}`;
}

export function displayPhone(stored: string | null | undefined) {
  const value = stored ?? "";
  const formatted = formatPhone(value);

  return formatted.replace(/\D/g, "") === value.replace(/\D/g, "")
    ? formatted
    : value;
}

export function withDialCode(raw: string, country: string) {
  const { dialCode, phoneGroups } = countryConfig(country);
  const digits = raw.replace(/\D/g, "");

  if (
    raw.trimStart().startsWith("+") ||
    dialCode === "" ||
    digits.length !== nationalLength(phoneGroups)
  ) {
    return raw;
  }

  return formatPhone(`+${dialCode}${digits}`);
}

export function maskInput(
  input: HTMLInputElement,
  format: (value: string) => string,
  overflows?: (value: string) => boolean
) {
  let raw = input.value;
  let caret = input.selectionStart ?? raw.length;

  if (overflows?.(raw)) {
    raw = raw.slice(0, caret - 1) + raw.slice(caret);
    caret -= 1;
    input.value = raw;
    input.setSelectionRange?.(caret, caret);
  }

  const next = format(raw);

  if (next === raw) {
    return;
  }

  let pending = [...raw.slice(0, caret)].filter((char) =>
    SIGNIFICANT.test(char)
  ).length;
  let position = 0;

  while (position < next.length && pending > 0) {
    if (SIGNIFICANT.test(next[position])) {
      pending -= 1;
    }
    position += 1;
  }

  input.value = next;
  input.setSelectionRange?.(
    caret >= raw.length ? next.length : position,
    caret >= raw.length ? next.length : position
  );
}
