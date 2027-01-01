// The two seconds in which a purchase opens the learner's way (S49, D-204,
// WP-258): the barrier goes up, the car drives to the finish, and the choice
// gives way to how long all of it is open.
//
// Everything follows one value that goes evenly from 0 to 1, so that it all
// keeps step.
import { useEffect, useEffectEvent, useState } from 'react';
import {
  Easing,
  ReduceMotion,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { sheetLeaving } from '../design/Sheet';

/** A value that a drawing follows and never sets. */
export type Followed = Readonly<Pick<SharedValue<number>, 'get'>>;

/** How long the way takes to open, in ms. */
const openingTime = 2400;
/** How long it waits before it opens, until the sheet of the purchase has gone and the way stands in the ring, in ms. */
const lead = sheetLeaving + 260;

/** From where to where of that time each part of the motion goes. */
export const openingSteps = {
  barrier: [0, 0.34],
  car: [0.26, 1],
} as const;

/** When the words and the button say something new. */
const wordsChange = 0.3;

/** How far the page has come: before the opening, with the new words, and with the way open. */
export type OpeningStage = 'before' | 'words' | 'done';

/**
 * Opens the way once `opens` is true. With reduced motion the opened way shows
 * at once.
 *
 * @param onStart Runs as the barrier starts to open, such as for the haptic.
 */
export function useOpening(
  opens: boolean,
  onStart: () => void,
): { change: SharedValue<number>; stage: OpeningStage } {
  const reduceMotion = useReducedMotion();
  const change = useSharedValue(0);
  const [stage, setStage] = useState<OpeningStage>('before');
  const started = useEffectEvent(onStart);
  useEffect(() => {
    if (!opens) return undefined;
    const time = reduceMotion ? 0 : openingTime;
    const timers = [
      setTimeout(() => {
        const even = { duration: time, easing: Easing.linear, reduceMotion: ReduceMotion.Never };
        change.set(withTiming(1, even));
        started();
      }, lead),
      ...(
        [
          [wordsChange, 'words'],
          [1, 'done'],
        ] as const
      ).map(([at, next]) =>
        setTimeout(
          () => {
            setStage(next);
          },
          lead + at * time,
        ),
      ),
    ];
    return () => {
      timers.forEach(clearTimeout);
    };
  }, [opens, change, reduceMotion]);
  return { change, stage };
}

/** How far a part of the motion has gone, from 0 to 1. */
export function stepOf(value: number, [from, to]: readonly [number, number]): number {
  'worklet';
  return Math.min(1, Math.max(0, (value - from) / (to - from)));
}

/** Starts and ends slowly, for what moves or changes in place. */
export function smooth(share: number): number {
  'worklet';
  return share * share * (3 - 2 * share);
}
