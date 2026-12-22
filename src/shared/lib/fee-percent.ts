export function parseFeePercent(value: string): number | null {
  const text = value.trim().replace(",", ".");

  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text)) {
    return null;
  }

  const bps = Math.round(Number(text) * 100);

  return bps <= 10000 ? bps : null;
}
