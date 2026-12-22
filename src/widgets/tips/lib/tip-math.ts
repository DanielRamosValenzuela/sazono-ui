export type TipWeight = { staffUserId: string; weight: number };

export function previewSplit(total: string, weights: TipWeight[]) {
  const unitsPerWhole = Number.isInteger(Number(total)) ? 1 : 100;
  const units = BigInt(Math.round(Number(total) * unitsPerWhole));
  const scaledWeights = weights.map((item) =>
    BigInt(Math.round(item.weight * 100)),
  );
  const zero = BigInt(0);
  const weightSum = scaledWeights.reduce((sum, weight) => sum + weight, zero);

  if (weightSum === zero) {
    return new Map<string, number>();
  }

  const shares = weights.map((item, index) => ({
    staffUserId: item.staffUserId,
    units: (units * scaledWeights[index]) / weightSum,
    remainder: (units * scaledWeights[index]) % weightSum,
  }));
  let left = shares.reduce((rest, share) => rest - share.units, units);

  for (const share of [...shares].sort(
    (a, b) =>
      Number(b.remainder - a.remainder) ||
      a.staffUserId.localeCompare(b.staffUserId),
  )) {
    if (left <= zero) {
      break;
    }

    share.units += BigInt(1);
    left -= BigInt(1);
  }

  return new Map(
    shares.map((share) => [
      share.staffUserId,
      Number(share.units) / unitsPerWhole,
    ]),
  );
}

export type ProposalIssue = "noMembers" | "noWaiter" | "percent";

export function percentTotal(percents: string[]) {
  return (
    percents.reduce(
      (sum, value) => sum + Math.round((Number(value) || 0) * 100),
      0,
    ) / 100
  );
}

export function proposalIssue(
  splitMethod: "EQUAL" | "PERCENT",
  members: { roles: readonly string[]; percent: string }[],
): ProposalIssue | null {
  if (members.length === 0) {
    return "noMembers";
  }

  if (!members.some((member) => member.roles.includes("WAITER"))) {
    return "noWaiter";
  }

  if (splitMethod === "PERCENT") {
    const valid = members.every((member) =>
      /^\d{1,3}([.,]\d{1,2})?$/.test(member.percent.trim()),
    );
    const percents = members.map((member) => toNumberText(member.percent));

    if (
      !valid ||
      percents.some((value) => Number(value) <= 0) ||
      percentTotal(percents) !== 100
    ) {
      return "percent";
    }
  }

  return null;
}

export function toNumberText(value: string) {
  return value.trim().replace(",", ".");
}
