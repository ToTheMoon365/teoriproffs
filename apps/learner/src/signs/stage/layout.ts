// Where everything stands on the page of the road signs (S18, WP-258), from the
// bar at the top to the button at the foot: the signs along the road, the dots
// that say which of the next ones is in front, and the words of that sign. The
// signs take the room that the rest leaves. On a phone that is too low, or with
// a large text, the page is higher than the phone and scrolls.
import { goHeight } from '../../design/GoButton';

import { stage } from './standing';

/** In dp at a fit of 1: the bar, the dots, the words of a sign, and the button with the air over it and under. */
export const rooms = {
  bar: 58,
  dots: 30,
  words: 184,
  foot: goHeight,
  over: 10,
  under: 16,
} as const;
/** The stage against the sketch on a phone of its width, and the least and the largest that it gets: the sign in front is the one thing to look at, with air around it. */
const usual = 0.8;
const least = 0.56;
const largest = 1.05;
/** The share of the air on a tall phone that lies over the signs, whose words stand close under them. */
const over = 0.66;

export interface SignsLayout {
  /** The size of the stage against the sketch, how high it is, and how far down on it the foot of the sign in front is. */
  size: number;
  stage: number;
  foot: number;
  /** How far down on the page that foot is. */
  down: number;
  words: number;
  /** How high the whole page is. */
  height: number;
}

export function signsLayout(
  screen: { width: number; height: number },
  bars: { top: number; bottom: number },
  fit: number,
  fontScale: number,
): SignsLayout {
  const words = rooms.words * fit * fontScale;
  const rest =
    bars.top +
    (rooms.bar + rooms.dots + rooms.over + rooms.foot + rooms.under) * fit +
    words +
    bars.bottom;
  const drawn = stage.over + stage.under;
  const room = screen.height - rest;
  const size = Math.min(
    largest,
    Math.max(least, Math.min((usual * screen.width) / stage.width, room / drawn)),
  );
  const high = Math.max(room, drawn * size);
  const foot = stage.over * size + (high - drawn * size) * over;
  return {
    size,
    stage: high,
    foot,
    down: bars.top + rooms.bar * fit + foot,
    words,
    height: rest + high,
  };
}
