export const CONTACT_PHONE_MAX_LENGTH = 31;

const PHONE_PATTERN = /^\+?[0-9 ()-]{6,30}$/;
const AT_LEAST_SIX_DIGITS = /^(?:\D*\d){6}/;

export function isValidContactPhone(raw: string) {
  const value = raw.trim();

  return (
    value === "" ||
    (PHONE_PATTERN.test(value) && AT_LEAST_SIX_DIGITS.test(value))
  );
}
