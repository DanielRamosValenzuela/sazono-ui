export const REDACTED_VALUE = "[oculto]";

export function isRedactedValue(value: string | null | undefined) {
  return value === REDACTED_VALUE;
}
