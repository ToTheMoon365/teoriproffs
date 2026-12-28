// How large the deer of the country road are (SWR-APP-540).
import { mix, smooth } from '@teoriproffs/simulator';

/**
 * The mother and the young one that follows her: how much larger each is than a
 * real one, so that one sees them in time on the small picture of a phone. High
 * above the road, between so many metres, they grow by so much more.
 */
const sizes = [1.8, 1.45];
const fromAbove = { between: [12, 40], grows: 1.3 } as const;

/** How many there are. */
export const deerInAll = sizes.length;

/** How many times as large as a real one each of them is, for whoever looks from so many metres over the road. */
export const largeFrom = (high: number): readonly number[] =>
  sizes.map((size) => size * mix(1, fromAbove.grows, smooth(...fromAbove.between, high)));
