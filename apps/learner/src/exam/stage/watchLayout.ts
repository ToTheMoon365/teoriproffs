// Where the stopwatch of Prov stands (S33, WP-258). It comes from its sign on
// Home and stays the one thing to look at: on the page with the score of the
// latest exam in its dial, and before an exam with the time. So all of these
// have it in the same place, and nothing jumps between them.
import { rooms } from '../../part/rooms';

/**
 * The picture of the watch, in shares of its side: how far down its upper and
 * its lower end are, and the middle of its dial.
 */
export const drawn = { top: 0.032, bottom: 0.93, middle: 0.5568 } as const;
/** The ring in the dial, inside the minutes: how wide it is and how thick, and the size of the figure in it, in shares of the side. */
export const dial = { ring: 0.532, thick: 0.041, figure: 0.17, under: 0.052 } as const;

/** The most room that the watch takes, in shares of the screen, and the least and the most in dp at a fit of 1. */
const sizes = { wide: 0.82, high: 0.42, least: 200, most: 440 } as const;
/** In dp at a fit of 1: the air between the watch and its words, how high these are, and the foot with a quiet way under its button. */
const under = { air: 24, words: 92, foot: 122 } as const;
/** The share of the air on a tall phone that lies over the watch. */
const over = 0.5;

export interface WatchLayout {
  /** How wide and how high the picture of the watch is. */
  side: number;
  /** How far down on the page the middle of its dial is, and where its words begin. */
  middle: number;
  words: number;
  /** How high the whole page is. On a phone that is too low, or with a large text, it scrolls. */
  height: number;
}

export function watchLayout(
  screen: { width: number; height: number },
  bars: { top: number; bottom: number },
  fit: number,
  fontScale: number,
): WatchLayout {
  const bar = bars.top + rooms.bar * fit;
  const rest = (under.air + under.words * fontScale + under.foot) * fit + bars.bottom;
  const room = screen.height - bar - rest;
  const tall = drawn.bottom - drawn.top;
  const side = Math.max(
    sizes.least * fit,
    Math.min(sizes.most * fit, sizes.wide * screen.width, sizes.high * screen.height, room / tall),
  );
  const top = bar + Math.max(0, room - side * tall) * over;
  return {
    side,
    middle: top + (drawn.middle - drawn.top) * side,
    words: top + side * tall + under.air * fit,
    height: Math.max(screen.height, bar + side * tall + rest),
  };
}
