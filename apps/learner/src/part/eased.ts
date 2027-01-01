/** From 0 to 1 while `at` goes from `from` to `to`, without a corner at either end. */
export function eased(from: number, to: number, at: number): number {
  'worklet';
  const share = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return share * share * (3 - 2 * share);
}
