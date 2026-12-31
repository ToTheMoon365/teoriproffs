import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { meaningColours } from '../../design/tokens';
import { partColours } from '../../home/parts';

const look = partColours.signs;

/** In dp at a fit of 1: how wide the ring is, and how thick. */
const wide = 158;
const thick = 13;
const radius = (wide - thick) / 2;
const round = 2 * Math.PI * radius;
/** In ms: the ring fills calmly, once the page is there. */
const fills = { wait: 220, time: 1100 } as const;

const MovingCircle = Animated.createAnimatedComponent(Circle);

/** How many signs of a round the learner had right at the first try, in a ring that fills with them (S44, WP-258). */
export function TryRing({ right, total, line }: { right: number; total: number; line: string }) {
  const fit = useFit();
  const still = useReducedMotion();
  const share = total === 0 ? 0 : right / total;
  const filled = useSharedValue(still ? share : 0);
  useEffect(() => {
    if (still) return;
    filled.set(
      withDelay(
        fills.wait,
        withTiming(share, { duration: fills.time, easing: Easing.bezier(0.3, 0.7, 0.2, 1) }),
      ),
    );
  }, [filled, share, still]);
  const drawn = useAnimatedProps(() => ({ strokeDashoffset: round * (1 - filled.get()) }));
  const box = `0 0 ${String(wide)} ${String(wide)}`;
  const middle = wide / 2;
  return (
    <View style={[styles.ring, { width: wide * fit, height: wide * fit }]}>
      <Svg width={wide * fit} height={wide * fit} viewBox={box} style={StyleSheet.absoluteFill}>
        <Circle
          cx={middle}
          cy={middle}
          r={radius}
          fill="rgba(255, 255, 255, 0.5)"
          stroke="rgba(107, 82, 16, 0.13)"
          strokeWidth={thick}
        />
        {share > 0 ? (
          <MovingCircle
            cx={middle}
            cy={middle}
            r={radius}
            fill="none"
            stroke={meaningColours.good.mark}
            strokeWidth={thick}
            strokeLinecap="round"
            strokeDasharray={[round, round]}
            transform={`rotate(-90 ${String(middle)} ${String(middle)})`}
            animatedProps={drawn}
          />
        ) : null}
      </Svg>
      <AppText style={styles.right} testID="round-end-right">
        {String(right)}
      </AppText>
      <AppText style={styles.of}>{line}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center' },
  right: { fontSize: 54, lineHeight: 58, fontWeight: '600', letterSpacing: -1.8 },
  of: { color: look.ink, fontSize: 15, lineHeight: 19, fontWeight: '600' },
});
