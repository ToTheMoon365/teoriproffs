// Where the mirror hangs that shows the road behind over the scene
// (rear-mirror.ts), for the mirror itself and for what is said of it.
import type { Bar } from './labels';

/** How wide and high it is, and how far from the edge of the screen, in dp. */
const wide = 264;
const high = 62;
const side = 16;

/** Its middle from the left, how wide it is, and how far down its lower edge is, in dp. It hangs beside the buttons of the app. */
export function mirrorOn(
  [across]: readonly [wide: number, high: number],
  bar: Bar,
): { readonly middle: number; readonly across: number; readonly low: number } {
  const free = across - bar.wide - side;
  const own = Math.min(wide, free);
  const start = bar.side === 'right' ? side : bar.wide;
  return { middle: start + free / 2, across: own, low: bar.from + (own / wide) * high };
}
