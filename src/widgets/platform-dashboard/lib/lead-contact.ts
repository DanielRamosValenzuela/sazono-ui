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

export function mailtoUrl(email: string) {
  return `mailto:${email.trim()}`;
}
