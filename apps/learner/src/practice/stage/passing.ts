// How one question of practice gives way to the next (S07, WP-258): its card
// goes off to the left, as from the deck of Övning, and the next one comes up
// from under it. The answers of the one go out before those of the other come.
import { Animated } from 'react-native';

import { eased } from '../../part/eased';
import { unseen } from '../../part/motion';
import type { Way } from '../../part/turning';

/** In ms: all of it. */
export const passTime = 520;

/** How far off a card goes, in widths of the page, so that it is out of sight before it slows down, and how it leans then. */
const off = 1.5;
const leans = { away: -9, under: -2.2 } as const;
/** How much smaller the next card lies, and how far down its answers begin, in dp. */
const small = 0.94;
const low = 16;

const steps = 24;
const shares = Array.from({ length: steps + 1 }, (_, step) => step / steps);

/**
 * How a question goes with how far it is from the one that shows: from 1, where
 * it waits, over 0, where it shows, to -1, where it has gone.
 */
function way(coming: (at: number) => number, going: (at: number) => number): Way<number> {
  return {
    inputRange: [...shares.map((at) => at - 1), ...shares.slice(1)],
    outputRange: [
      ...shares.map((at) => going(1 - at)),
      ...shares.slice(1).map((at) => coming(1 - at)),
    ],
    extrapolate: 'clamp',
  };
}

/**
 * @param number Which question it is.
 * @param at Which question shows, as a number that the phone moves.
 * @param width The width of the page, in dp.
 */
export function passingOf(number: number, at: Animated.Value, width: number) {
  const far = Animated.subtract(number, at);
  const lean = way(
    (by) => leans.under * (1 - eased(0.1, 1, by)),
    (by) => leans.away * eased(0, 1, by),
  );
  return {
    card: {
      opacity: far.interpolate(
        way(
          // The phone has drawn it before it comes.
          (by) => Math.max(unseen, eased(0, 0.14, by)),
          (by) => (by < 1 ? 1 : 0),
        ),
      ),
      transform: [
        {
          translateX: far.interpolate(
            way(
              () => 0,
              (by) => -off * width * eased(0, 1, by),
            ),
          ),
        },
        {
          rotate: far.interpolate({
            ...lean,
            outputRange: lean.outputRange.map((by) => `${String(by)}deg`),
          }),
        },
        {
          scale: far.interpolate(
            way(
              (by) => small + (1 - small) * eased(0.1, 1, by),
              () => 1,
            ),
          ),
        },
      ],
    },
    /** The two cards under it, which change places at once, while the card that goes still lies over them. */
    behind: {
      opacity: far.interpolate(
        way(
          (by) => eased(0, 0.2, by),
          (by) => 1 - eased(0, 0.2, by),
        ),
      ),
    },
    answers: {
      opacity: far.interpolate(
        way(
          (by) => Math.max(unseen, eased(0.4, 0.85, by)),
          (by) => 1 - eased(0, 0.35, by),
        ),
      ),
      transform: [
        {
          translateY: far.interpolate(
            way(
              (by) => low * (1 - eased(0.4, 1, by)),
              () => 0,
            ),
          ),
        },
      ],
    },
  };
}

export type Passing = ReturnType<typeof passingOf>;

/**
 * How what lies over the foot of the page goes with its question, such as the
 * explanation in the review of an exam: it rises as the answers of the question
 * come, and goes out before those of the next one.
 */
export function risingOf(number: number, at: Animated.Value) {
  const far = Animated.subtract(number, at);
  return {
    /** How far down it still is, as a share of its height. */
    down: far.interpolate(
      way(
        (by) => 1 - eased(0.35, 1, by),
        () => 0,
      ),
    ),
    opacity: far.interpolate(
      way(
        () => 1,
        (by) => 1 - eased(0, 0.3, by),
      ),
    ),
  };
}
