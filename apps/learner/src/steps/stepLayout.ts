// How a step of the way in lies (WP-258): the thing that it is about in 3D, its
// words and what the learner does, one under the other in the middle, over the
// green button. They stand at the same places in every step.
import { minTouchSize } from '../design/tokens';
import { rooms } from '../part/rooms';

/** In dp at a fit of 1: a thing at most and at least, the title and a line under it, the air under them, and the highest of what the learner does. */
const high = { thing: 200, least: 84, title: 34, line: 23, under: 20, does: 236 } as const;
/** How much of the air on a tall phone lies over the thing. */
const over = 0.4;
/** How near the phone's own bar the thing may come on a low phone, beside the round button, in dp at a fit of 1. */
const nearest = 6;

export interface StepLayout {
  /** How far down the phone's own bar and the round button go. */
  top: number;
  /** The room of the thing, and how far down it begins. */
  thing: { y: number; high: number };
  /** How far down the words begin. */
  words: number;
  /** The room of the words, with two lines under the title, and the air under them. */
  wordsHigh: number;
  under: number;
  /** How high the foot is, and how much of it the quiet way takes, from the edge of the phone. */
  foot: number;
  quiet: number;
}

export function stepLayout(
  screen: { height: number },
  bars: { top: number; bottom: number },
  fit: number,
  fontScale: number,
): StepLayout {
  const top = bars.top + rooms.bar * fit;
  const quiet = bars.bottom + (rooms.quiet + minTouchSize) * fit;
  const foot = quiet + (rooms.foot + rooms.over) * fit;
  const wordsHigh = (high.title + 2 * high.line) * fit * fontScale;
  const room = screen.height - top - foot - wordsHigh - (rooms.dots + high.under + high.does) * fit;
  const thing = Math.max(high.least * fit, Math.min(high.thing * fit, room));
  const air = room - thing;
  const y = air > 0 ? top + air * over : top + Math.max(air, (nearest - rooms.bar) * fit);
  return {
    top,
    thing: { y, high: thing },
    words: y + thing + rooms.dots * fit,
    wordsHigh,
    under: high.under * fit,
    foot,
    quiet,
  };
}
