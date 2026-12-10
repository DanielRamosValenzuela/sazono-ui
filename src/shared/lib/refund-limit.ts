export function isRefundLimitLoosened(
  from: number | null,
  to: number | null
) {
  return to !== null && to > (from ?? 0);
}
