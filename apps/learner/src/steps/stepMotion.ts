// How one step of the way in gives its place to the next (WP-258). What they
// have in common stands still: the sky, the round button and the green one.
// Only the words and what the learner does there change, in the same place.
import { Easing, ReduceMotion, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { eased } from '../part/eased';

/** In ms: how long it takes. */
export const stepTime = 460;
/** How far the words go to the side as they come and go, in dp at a fit of 1. */
export const aside = 30;
/** So little shows of a step that nobody sees it, but the phone has drawn it before it comes. */
const unseen = 0.004;

/** How much shows of the words of a step that is `far` steps from the one in front. Those that go are nearly gone as the next ones come. */
export function wordsShown(far: number): number {
  'worklet';
  return Math.max(unseen, 1 - eased(0, 0.62, Math.abs(far)));
}

/** How much shows of the thing of a step: the next one comes over the one that goes, in its place. */
export function thingShown(arrived: number, left: number): number {
  'worklet';
  return Math.max(unseen, eased(0.1, 0.6, arrived) * (1 - eased(0.45, 0.9, left)));
}

/** How much shows of a thing that the keyboard has left `size` of its room. One that would be too small to see goes. */
export function thingInRoom(size: number): number {
  'worklet';
  return eased(0.45, 0.7, size);
}

/** Takes a step in or out, softly at both ends, and calls `done` once it has come to rest. With reduced motion it only fades. */
export function stepTo(to: number, done?: () => void): number {
  const finish = (finished?: boolean) => {
    'worklet';
    if (finished === true && done !== undefined) scheduleOnRN(done);
  };
  return withTiming(
    to,
    {
      duration: stepTime,
      easing: Easing.bezier(0.38, 0, 0.18, 1),
      reduceMotion: ReduceMotion.Never,
    },
    finish,
  );
}
