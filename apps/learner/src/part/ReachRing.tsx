// A ring that fills and changes its colour softly (WP-258). Round the way to the
// test (S28) it is how much of the time until the test an access lasts: all of it
// is green, and an access that ends before the test leaves a gap and is orange.
// Round the steering wheel (S37) it fills when the phone has found its place.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import type { PartColours } from '../home/parts';

const MovingCircle = Animated.createAnimatedComponent(Circle);
/** The air round the ring in its picture, in dp, which would otherwise cut its edge. */
const air = 2;
const moves = { duration: 460, easing: Easing.bezier(0.3, 0, 0.2, 1) } as const;

export function ReachRing({
  size,
  thick,
  share,
  colour,
  look,
}: {
  size: number;
  thick: number;
  /** How much of it is full, from 0 to 1. */
  share: number;
  colour: string;
  look: PartColours;
}) {
  const still = useReducedMotion();
  const radius = (size - thick) / 2;
  const whole = size + 2 * air;
  const middle = whole / 2;
  const length = 2 * Math.PI * radius;
  const full = useSharedValue(share);
  const from = useSharedValue(colour);
  const to = useSharedValue(colour);
  const tint = useSharedValue(1);
  useEffect(() => {
    if (to.get() === colour && full.get() === share) return;
    from.set(to.get());
    to.set(colour);
    tint.set(0);
    const how = still ? { duration: 0 } : moves;
    tint.set(withTiming(1, how));
    full.set(withTiming(share, how));
  }, [share, colour, still, full, from, to, tint]);
  const drawn = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - full.get()),
    stroke: interpolateColor(tint.get(), [0, 1], [from.get(), to.get()]),
  }));
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.ring, { width: size, height: size }]}
    >
      <Svg width={whole} height={whole} style={styles.drawn} pointerEvents="none">
        <Circle
          cx={middle}
          cy={middle}
          r={radius}
          fill="none"
          stroke={`${look.ink}1c`}
          strokeWidth={thick}
        />
        <MovingCircle
          cx={middle}
          cy={middle}
          r={radius}
          fill="none"
          strokeWidth={thick}
          strokeLinecap="round"
          strokeDasharray={[length, length]}
          transform={`rotate(-90 ${String(middle)} ${String(middle)})`}
          animatedProps={drawn}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center' },
  drawn: { position: 'absolute', left: -air, top: -air },
});
