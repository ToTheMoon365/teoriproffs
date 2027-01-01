import { useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { useFit } from '../design/fit';

import { useKeyboardHeight } from './StepGround';

/** The air between the keyboard and what rides on it, and over the button, in dp at a fit of 1. */
const air = { under: 12, over: 6 } as const;

/**
 * How the keyboard takes the foot of a step up with it, and what stands over
 * the foot as far as it must (WP-258).
 */
export function useRide({
  height,
  foot,
  quiet,
  bar,
  top,
  quietRides,
}: {
  /** How high the screen is. */
  height: number;
  /** How far over the edge of the phone the foot goes, how much of that the quiet way takes, and how much the phone's own bar, in dp. */
  foot: number;
  quiet: number;
  bar: number;
  /** How far up what the learner does may go. */
  top: number;
  /** How far the quiet way rides with the button, from 0, where the keyboard covers it, to 1. */
  quietRides?: SharedValue<number> | undefined;
}) {
  const fit = useFit();
  const keyboard = useKeyboardHeight();
  /** Where what the learner does begins and ends on the page, and how far that is scrolled. */
  const begins = useSharedValue(0);
  const ends = useSharedValue(0);
  const scrolled = useSharedValue(0);
  const lift = useDerivedValue(() => {
    const up = keyboard.get();
    const stays = quiet + (bar - quiet) * (quietRides?.get() ?? 0);
    return up <= 0 ? 0 : Math.max(0, up + air.under * fit - stays);
  });
  const shift = useDerivedValue(() => {
    if (lift.get() <= 0) return 0;
    const over = ends.get() - (height - foot - lift.get() - air.over * fit);
    return Math.max(0, Math.min(over, begins.get() - top) - scrolled.get());
  });
  return { keyboard, begins, ends, scrolled, lift, shift };
}
