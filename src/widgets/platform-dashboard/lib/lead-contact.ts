const MIN_PHONE_DIGITS = 8;
const CHILE_COUNTRY_CODE = "56";

const CHILE_NATIONAL_NUMBER = /^[2-9]\d{8}$/;

export function whatsappUrl(phone: string | null | undefined) {
  const raw = (phone ?? "").trim();
  let digits = raw.replace(/\D/g, "");

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  if (!raw.startsWith("+") && CHILE_NATIONAL_NUMBER.test(digits)) {
    digits = `${CHILE_COUNTRY_CODE}${digits}`;
  }

  return digits.length >= MIN_PHONE_DIGITS ? `https://wa.me/${digits}` : null;
}

export function telUrl(phone: string | null | undefined) {
  const value = (phone ?? "").replace(/[^\d+]/g, "");

  return value.replace(/\+/g, "").length > 0 ? `tel:${value}` : null;
}

const MAX_EMAIL_LENGTH = 254;
const EMAIL_PATTERN =
  /^([\p{L}\p{N}._+-]+)@([\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+)$/u;

function encodeMailtoPart(value: string) {
  return encodeURIComponent(value).replace(/%2B/g, "+");
}

export function mailtoUrl(email: string | null | undefined) {
  const value = (email ?? "").trim();
  const match = value.length <= MAX_EMAIL_LENGTH ? EMAIL_PATTERN.exec(value) : null;

  return match
    ? `mailto:${encodeMailtoPart(match[1])}@${encodeMailtoPart(match[2])}`
    : null;
}
