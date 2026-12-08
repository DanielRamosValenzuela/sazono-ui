const MIN_PHONE_DIGITS = 8;
const CHILE_COUNTRY_CODE = "56";

export function whatsappUrl(phone: string | null | undefined) {
  let digits = (phone ?? "").replace(/\D/g, "");

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  if (digits.length === 9 && digits.startsWith("9")) {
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
