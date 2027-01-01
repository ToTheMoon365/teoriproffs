// The two seconds in which a purchase opens the learner's road (S49, D-204):
// the barrier opens and the car drives on, the choice gives way to what holds
// now, and each part gets its check. The words of the offer are gone before the
// new ones come, so that no two stand in the same place.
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

/** How long the road takes to open, in ms. */
const openingTime = 2000;
/** How long it waits before it opens, until the sheet of the purchase has gone and the page is at its top, in ms. */
const lead = sheetLeaving + 80;

/** From where to where of the two seconds each part of the motion goes. */
export const openingSteps = {
  barrier: [0, 0.3],
  car: [0.2, 1],
  /** What the offer said, and what holds now. */
  goes: [0.08, 0.26],
  comes: [0.32, 0.5],
  /** The check of the first part, and how much later each of the others comes. */
  check: [0.46, 0.62],
  checkAfter: 0.065,
} as const;

/** When the button and the bar say something new, between the words that go and those that come. */
const wordsChange = 0.29;

/** How far the page has come: before the opening, with the new words, and with the road open. */
export type OpeningStage = 'before' | 'words' | 'done';

/**
 * Opens the road once `opens` is true. With reduced motion the opened road
 * shows at once.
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
export function stepOf(value: number, [from, to]: readonly [number, number], after = 0): number {
  'worklet';
  return Math.min(1, Math.max(0, (value - after - from) / (to - from)));
}

/** Starts and ends slowly, for what moves or changes in place. */
export function smooth(share: number): number {
  'worklet';
  return share * share * (3 - 2 * share);
}

/** Starts fast and settles, for what opens or comes. */
export function settle(share: number): number {
  'worklet';
  return 1 - (1 - share) ** 4;
}
