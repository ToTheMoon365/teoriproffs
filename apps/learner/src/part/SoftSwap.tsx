// What gives way to something else in the same place by a short fade (WP-258),
// such as a line of words as the learner chooses another access period. What
// stands there first is there at once.
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { even, move, native } from './motion';

/** In ms, and from where to where of it the one goes and the other comes. */
const time = 340;
const goes = { inputRange: [0, 0.45], outputRange: [1, 0], extrapolate: 'clamp' } as const;
const comes = { inputRange: [0.3, 1], outputRange: [0, 1], extrapolate: 'clamp' } as const;

interface Both<Value> {
  now: Value;
  /** What is on its way out, if anything is. */
  was: { value: Value } | undefined;
  change: Animated.Value;
}

export function SoftSwap<Value>({
  value,
  keyOf,
  style,
  children,
}: {
  value: Value;
  /** What tells one from another. */
  keyOf: (value: Value) => string;
  /** How each of them lies in the place. */
  style?: ViewStyle;
  children: (value: Value) => ReactNode;
}) {
  const still = useReducedMotion();
  const [both, setBoth] = useState<Both<Value>>(() => ({
    now: value,
    was: undefined,
    change: native(1),
  }));
  if (keyOf(both.now) !== keyOf(value)) {
    setBoth({
      now: value,
      was: still ? undefined : { value: both.now },
      // Each change has a value of its own, so that the new one never shows before it comes.
      change: native(still ? 1 : 0),
    });
  } else if (both.now !== value) {
    // The same one, which looks a little different now, and goes out as it looked last.
    setBoth({ ...both, now: value });
  }
  const { was, change } = both;
  useEffect(() => {
    if (was === undefined) return undefined;
    const moves = move(change, 1, time, even);
    moves.start(({ finished }) => {
      if (finished) setBoth((last) => (last.was === was ? { ...last, was: undefined } : last));
    });
    return () => {
      moves.stop();
    };
  }, [was, change]);
  return (
    <View style={styles.place}>
      {was === undefined ? null : (
        <Animated.View
          key={keyOf(was.value)}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[style, styles.over, { opacity: change.interpolate(goes) }]}
        >
          {children(was.value)}
        </Animated.View>
      )}
      <Animated.View key={keyOf(value)} style={[style, { opacity: change.interpolate(comes) }]}>
        {children(value)}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { alignSelf: 'stretch' },
  over: { position: 'absolute', top: 0, start: 0, end: 0 },
});
