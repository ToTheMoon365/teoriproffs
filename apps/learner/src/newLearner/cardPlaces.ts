// Where the learner's card stands on the pages of S31 (WP-258): large in the
// middle on the welcome and at the end, and where every step of the way in has
// its thing on the questions.
import { rooms } from '../part/rooms';
import type { StepLayout } from '../steps/stepLayout';

/** The width of a card that lies straight, against its height. */
export const straightRatio = 664 / 418;
/** In dp at a fit of 1: how wide the card is at most on the welcome and the end, with the air at its sides, and on a question. */
const wide = { large: 316, side: 40, small: 246 } as const;
/** How much of the air lies over the card on the welcome and the end. */
const over = 0.42;

export interface CardPlaces {
  /** How wide the card is there, and how far down its middle is. */
  large: { width: number; middle: number };
  small: { width: number; middle: number };
  /** How far down the words begin on the welcome and the end. */
  words: number;
}

export function cardPlaces(
  screen: { width: number; height: number },
  { top, thing, words, wordsHigh, foot }: StepLayout,
  fit: number,
): CardPlaces {
  const room = screen.height - top - foot - rooms.dots * fit - wordsHigh;
  const width = Math.min(
    wide.large * fit,
    screen.width - 2 * wide.side * fit,
    room * straightRatio,
  );
  const high = width / straightRatio;
  const from = top + Math.max(0, room - high) * over;
  return {
    large: { width, middle: from + high / 2 },
    small: {
      width: Math.min(wide.small * fit, 0.8 * thing.high * straightRatio),
      middle: thing.y + thing.high / 2,
    },
    // On a low phone they stand no higher than on a question.
    words: Math.max(words, from + high + rooms.dots * fit),
  };
}
