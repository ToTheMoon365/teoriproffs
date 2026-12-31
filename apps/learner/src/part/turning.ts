// How a thing turns round and has another one on its back (WP-258): a road
// sign on its post, and a card that shows its other side.
import type { Animated } from 'react-native';

/** What the phone needs to follow a number that goes with another. */
export interface Way<Value> {
  inputRange: number[];
  outputRange: Value[];
  extrapolate: 'clamp';
}

const steps = 24;
const shares = Array.from({ length: steps + 1 }, (_, step) => step / steps);
/** How far the one in front has turned at `share`, in radians, until it is seen from its edge. */
const leaving = (share: number) => (Math.PI / 2) * Math.min(1, 2 * share) ** 1.6;
/** How far the one behind has left to turn. */
const coming = (share: number) => (-Math.PI / 2) * Math.min(1, 2 - 2 * share) ** 1.6;

/** An angle that the phone has worked out, in radians, as a style takes it. */
export const angle = (radians: {
  interpolate: (config: {
    inputRange: number[];
    outputRange: string[];
  }) => Animated.AnimatedInterpolation<string>;
}) => radians.interpolate({ inputRange: [-2, 2], outputRange: ['-2rad', '2rad'] });

/**
 * How two things turn round as one while `spin` goes from `from` to one more:
 * the first turns away until it is seen from its edge, and then the other,
 * which hangs on its back, comes round.
 *
 * @param comes Whether it is the other one.
 * @returns How far it has turned, in radians, and how much shows of it.
 */
export function turnsRound(spin: Animated.Value, comes: boolean, from = 0) {
  const [first, last] = comes ? [0, 1] : [1, 0];
  const turned: Way<number> = {
    inputRange: shares.map((share) => from + share),
    outputRange: shares.map(comes ? coming : leaving),
    extrapolate: 'clamp',
  };
  return {
    turned: spin.interpolate(turned),
    shown: spin.interpolate({
      inputRange: [from, from + 0.499, from + 0.501, from + 1],
      outputRange: [first, first, last, last],
      extrapolate: 'clamp',
    }),
  };
}
