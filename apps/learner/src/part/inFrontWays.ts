// How the things of a row stand and go on a page that shows one of them at a
// time, large in front (useInFront): the next one on each side is small and faint.
import { eased } from './eased';
import type { Way } from './turning';

/** The thing on each side of the one in front: how far to the side against the width of the page, how large, how far down against the width of a thing, and how much shows of it. */
const next = { x: 0.57, size: 0.5, y: 0.05, shown: 0.42 } as const;

/** How far a finger goes from one thing to the next, in dp. */
export const reachOf = (width: number): number => next.x * width;

const reach = 2;
const steps = 12;
const places = Array.from({ length: 2 * reach * steps + 1 }, (_, place) => place / steps - reach);

/**
 * How a thing goes with how far it is from the front, in things. All of a row go
 * the same way.
 *
 * @param width How wide the page is, in dp.
 * @param wide How wide the thing in front is, in dp.
 */
export function waysOf(width: number, wide: number) {
  const way = (of: (far: number) => number): Way<number> => ({
    inputRange: [...places],
    outputRange: places.map(of),
    extrapolate: 'clamp',
  });
  /** How much it is the one in front, from 1 there to 0 one thing away. */
  const front = (far: number) => 1 - eased(0, 1, Math.abs(far));
  return {
    x: way((far) => far * next.x * width),
    y: way((far) => next.y * wide * (1 - front(far))),
    size: way((far) => next.size + (1 - next.size) * front(far)),
    shown: way(
      (far) => (next.shown + (1 - next.shown) * front(far)) * (1 - eased(1.1, 1.7, Math.abs(far))),
    ),
    front: way(front),
    /** The others wait this far out to the sides before they come in. */
    out: way((far) => Math.sign(far) * (1 - front(far)) * 0.16 * width),
    /** What stands under it goes before that of the next one comes. */
    words: way((far) => 1 - eased(0.1, 0.46, Math.abs(far))),
  };
}
export type InFrontWays = ReturnType<typeof waysOf>;
