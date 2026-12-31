import type { Animated } from 'react-native';

import { turning, type Way } from './standing';

/** An angle that the phone has worked out, in radians, as a style takes it. */
export const angle = (radians: {
  interpolate: (config: {
    inputRange: number[];
    outputRange: string[];
  }) => Animated.AnimatedInterpolation<string>;
}) => radians.interpolate({ inputRange: [-2, 2], outputRange: ['-2rad', '2rad'] });

const shares = Array.from({ length: turning.steps + 1 }, (_, step) => step / turning.steps);
const turningBy = (of: (share: number) => number, from: number): Way<number> => ({
  inputRange: shares.map((share) => from + share),
  outputRange: shares.map(of),
  extrapolate: 'clamp',
});

/**
 * How two signs turn round on one post while `spin` goes from `from` to one
 * more (S18, WP-258): the first turns away until it is seen from its edge, and
 * then the other, which hangs on its back, comes round.
 *
 * @param comes Whether it is the other one.
 * @returns How far it has turned, in radians, and how much shows of it.
 */
export function turnsRound(spin: Animated.Value, comes: boolean, from = 0) {
  const [first, last] = comes ? [0, 1] : [1, 0];
  return {
    turned: spin.interpolate(turningBy(comes ? turning.coming : turning.leaving, from)),
    shown: spin.interpolate({
      inputRange: [from, from + 0.499, from + 0.501, from + 1],
      outputRange: [first, first, last, last],
      extrapolate: 'clamp',
    }),
  };
}
