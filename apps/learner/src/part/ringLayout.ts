// How a page with a ring lies (RingPage, WP-258): one thing of a row stands large
// in it, with the next one at each side, small and faint. Under it stand its
// words, the three ways on or what else the page has there, and the button.
import { pageMargin } from '../design/tokens';

import { rooms } from './rooms';

/** In dp at a fit of 1: the words of a thing, the cards of the ways with the air over them and under, and a quiet way under the button. */
const high = { words: 62, over: 14, ways: 102, under: 12, quiet: 34 } as const;
/** How wide the ring is against the phone, and the least and the most in dp at a fit of 1. */
const sizes = { wide: 0.69, least: 172, most: 360 } as const;
/** How thick the ring is, and how much room it has for what stands in it, against its width. */
export const ringShares = { thick: 0.05, disc: 0.86 } as const;
/** How far the pill at the foot of the ring goes under it, against its width. */
const hangs = 0.06;
/** How much of the air on a tall phone lies over the ring, and between it and the dots. */
const air = { over: 0.42, under: 0.3 } as const;

/** How high a card of a way is, in dp at a fit of 1. */
export const wayHigh = high.ways;

export interface RingLayout {
  /** How wide the ring is, and what stands in it. */
  ring: number;
  disc: number;
  /** How high the stage is, and how far down on it the middle of the ring is. */
  stage: number;
  middle: number;
  words: number;
  /** The room of the ways, or of what stands in their place, and how far down in it they begin. */
  ways: number;
  waysFrom: number;
  /** How high the whole page is. On a phone that is too low, or with a large text, it scrolls. */
  height: number;
}

export function ringLayout(
  screen: { width: number; height: number },
  bars: { top: number; bottom: number },
  fit: number,
  fontScale: number,
  /** Whether a quiet way stands under the button. */
  quiet: boolean,
  /** How high the ways are, or what stands in their place, in dp at a fit of 1. */
  ways: number = high.ways,
): RingLayout {
  const words = high.words * fit * fontScale;
  const least = (high.over + ways + high.under + 36 * (fontScale - 1)) * fit;
  const rest =
    bars.top +
    (rooms.bar + rooms.dots + rooms.over + rooms.foot + (quiet ? high.quiet : rooms.under)) * fit +
    words +
    least +
    bars.bottom;
  const room = screen.height - rest;
  const ring = Math.max(
    sizes.least * fit,
    Math.min(sizes.most * fit, sizes.wide * (screen.width - pageMargin * fit), room / (1 + hangs)),
  );
  const spare = Math.max(0, room - ring * (1 + hangs));
  const stage = ring * (1 + hangs) + spare * (air.over + air.under);
  const more = spare * (1 - air.over - air.under);
  return {
    ring,
    disc: ring * ringShares.disc,
    stage,
    middle: spare * air.over + ring / 2,
    words,
    ways: least + more,
    waysFrom: high.over * fit + more / 2,
    height: rest + more + stage,
  };
}
