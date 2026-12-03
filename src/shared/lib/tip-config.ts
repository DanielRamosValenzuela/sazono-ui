export const DEFAULT_TIP_PRESETS = [0, 5, 10];
export const MAX_TIP_PERCENT = 30;
export const MAX_TIP_PRESETS = 6;

type TipConfigSource = {
  tipDefaultPercent?: number | null;
  tipPresets?: number[] | null;
};

export function isValidTipPercent(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= MAX_TIP_PERCENT
  );
}

export function parseTipPresets(text: string): number[] | null {
  const values = text
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(Number);
  const unique = Array.from(new Set(values)).sort((left, right) => left - right);

  return unique.length > 0 &&
    unique.length <= MAX_TIP_PRESETS &&
    unique.every(isValidTipPercent)
    ? unique
    : null;
}

export function resolveTipConfig(config: TipConfigSource | null | undefined) {
  const defaultPercent = isValidTipPercent(config?.tipDefaultPercent)
    ? config.tipDefaultPercent
    : 0;
  const configured = (config?.tipPresets ?? []).filter(isValidTipPercent);
  const presets = Array.from(
    new Set([...(configured.length > 0 ? configured : DEFAULT_TIP_PRESETS), defaultPercent])
  ).sort((left, right) => left - right);

  return { presets, defaultPercent };
}
