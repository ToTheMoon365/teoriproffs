/** How long the row would go on with the speed of the finger, in s, and how far of the way to the next sign is enough. */
const goesOn = 0.18;
const farEnough = 0.3;

/**
 * Where the row of road signs comes to rest after a finger (S18, SWR-APP-281):
 * at the sign after or before the one that it was at, when the finger has
 * drawn it far enough or lets it go fast enough that way, and otherwise back
 * at that one. A swipe never goes farther than one sign, however fast it is.
 *
 * @param from The place that the row was at.
 * @param at Where the finger lets it go, in signs.
 * @param speed How fast, in signs a second.
 */
export function swipeTo(
  from: number,
  at: number,
  speed: number,
  first: number,
  last: number,
): number {
  'worklet';
  const on = at + speed * goesOn - from;
  const to = on > farEnough ? from + 1 : on < -farEnough ? from - 1 : from;
  return Math.min(last, Math.max(first, to));
}
