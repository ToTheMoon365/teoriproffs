// A take is drawn in units of its own, a car being 30 of them long (film.ts). These
// put its parts on the screen, and move them by the clock of the take.
import type { Animated } from 'react-native';

export type Pair = readonly [number, number];

/** The place of something by units from a middle, which itself is so far from the corner. */
export const at =
  ([x, y]: Pair, unit: number) =>
  (left: number, top: number, wide: number, high: number) =>
    ({
      position: 'absolute',
      left: (x + left) * unit,
      top: (y + top) * unit,
      width: wide * unit,
      height: high * unit,
    }) as const;
/** A room round the middle of the drawing, so that whatever is in it turns round its own middle. */
export const round = ([wide, high]: Pair, unit: number) =>
  at([0, 0], unit)(-wide, -high, 2 * wide, 2 * high);

/** What goes evenly between the moments of a line, in numbers or, for a turn, in degrees. */
export const along = (clock: Animated.Value, at: readonly number[], values: readonly number[]) =>
  clock.interpolate({ inputRange: [...at], outputRange: [...values], extrapolate: 'clamp' });
export const turning = (clock: Animated.Value, at: readonly number[], degrees: readonly number[]) =>
  clock.interpolate({
    inputRange: [...at],
    outputRange: degrees.map((value) => `${String(value)}deg`),
    extrapolate: 'clamp',
  });

/** Numbers in units as numbers in dp. */
export const times = (values: readonly number[], by: number) => values.map((value) => value * by);
