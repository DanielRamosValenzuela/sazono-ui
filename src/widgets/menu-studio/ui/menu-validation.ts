export const MAX_PRICE_DIGITS = 9;

const PRICE_PATTERN = new RegExp(String.raw`^\d{1,${MAX_PRICE_DIGITS}}$`);
const DELTA_PATTERN = new RegExp(String.raw`^-?\d{1,${MAX_PRICE_DIGITS}}$`);

export function isNotBlank(value: string) {
  return value.trim().length > 0;
}

export function isValidPrice(value: string) {
  return PRICE_PATTERN.test(value.trim());
}

export function isValidPriceDelta(value: string) {
  return DELTA_PATTERN.test(value.trim());
}
