// Where the stopwatch of Prov stands (S33, WP-258). It comes from its sign on
// Home and stays the one thing to look at: on the page with the score of the
// latest exam in its dial, before an exam with the time, as the clock in the
// bar while the learner answers, and again in the middle with the result. So
// all of these have it in the same places, and nothing jumps between them.
import { barPlaces } from '../../book/barPlaces';
import { rooms } from '../../part/rooms';

/**
 * The picture of the watch, in shares of its side: how far down its upper and
 * its lower end are, the middle of its dial, and half of how wide it is.
 */
export const drawn = { top: 0.032, bottom: 0.93, middle: 0.5568, half: 0.382 } as const;
/** The ring in the dial, inside the minutes: how wide it is and how thick, and the size of the figure in it, in shares of the side. */
export const dial = { ring: 0.532, thick: 0.041, figure: 0.17, under: 0.052 } as const;

/** The most room that the watch takes, in shares of the screen, and the least and the most in dp at a fit of 1. */
const sizes = { wide: 0.82, high: 0.42, least: 200, most: 440 } as const;
/** In dp at a fit of 1: the air between the watch and its words, how high these are, and the foot with a quiet way under its button. */
const under = { air: 24, words: 184, foot: 122 } as const;
/** The share of the air on a tall phone that lies over the watch. */
const over = 0.5;

export interface WatchLayout {
  /** How wide and how high the picture of the watch is. */
  side: number;
  /** How far down on the page the middle of its dial is, and where its words begin. */
  middle: number;
  words: number;
  /** How high the room of the words is, over the foot. More words, or a large text, scroll there. */
  room: number;
}

export function watchLayout(
  screen: { width: number; height: number },
  bars: { top: number; bottom: number },
  fit: number,
  fontScale: number,
): WatchLayout {
  const bar = bars.top + rooms.bar * fit;
  const foot = screen.height - bars.bottom - under.foot * fit;
  const air = under.air * fit;
  const room = foot - bar - air - under.words * fontScale * fit;
  const tall = drawn.bottom - drawn.top;
  const side = Math.max(
    sizes.least * fit,
    Math.min(sizes.most * fit, sizes.wide * screen.width, sizes.high * screen.height, room / tall),
  );
  const top = bar + Math.max(0, room - side * tall) * over;
  const words = top + side * tall + air;
  return { side, middle: top + (drawn.middle - drawn.top) * side, words, room: foot - words };
}

/** The watch as the clock in the bar, in dp at a fit of 1: its picture, and the air after it. */
const inBar = { side: 50, air: 9 } as const;

export interface ClockPlace {
  side: number;
  /** The middle of its dial on the screen. */
  x: number;
  y: number;
  /** The room that it takes beside the round button, with the air after it. */
  room: number;
}

/** Where the watch is while an exam goes on: in the bar, right beside the round button. */
export function clockPlace(top: number, width: number, fit: number, rtl: boolean): ClockPlace {
  const side = inBar.side * fit;
  const { middle, beside } = barPlaces(top, fit);
  const half = drawn.half * side;
  const x = beside + half;
  return {
    side,
    x: rtl ? width - x : x,
    y: middle + (drawn.middle - (drawn.top + drawn.bottom) / 2) * side,
    room: 2 * half + inBar.air * fit,
  };
}
