import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useFit } from '../design/fit';
import { eased } from '../part/eased';
import { rooms } from '../part/rooms';
import { stepLook } from '../steps/stepLook';

/** In dp at a fit of 1, as the dots of every row (Dots). */
const dot = { size: 6, apart: 7 } as const;

/** A dot for each question of S31, of which those that have come are full. They come with the first question and go at the end. */
export function QuestionDots({
  at,
  count,
  top,
  label,
}: {
  /** Where the pages are. The welcome is 0, and the questions follow. */
  at: SharedValue<number>;
  count: number;
  /** How far down they stand, in dp. */
  top: number;
  /** What screen readers say, such as Fråga 2 av 5. */
  label: string | undefined;
}) {
  const fit = useFit();
  const shown = useAnimatedStyle(() => ({
    opacity: eased(0.4, 1, at.get()) * (1 - eased(0, 0.5, at.get() - count)),
  }));
  return (
    <Animated.View
      pointerEvents="none"
      accessible={label !== undefined}
      accessibilityLabel={label}
      style={[styles.dots, { top, height: rooms.dots * fit, gap: dot.apart * fit }, shown]}
      testID="new-learner-count"
    >
      {Array.from({ length: count }, (_, index) => (
        <QuestionDot key={index} question={index + 1} at={at} />
      ))}
    </Animated.View>
  );
}

function QuestionDot({ question, at }: { question: number; at: SharedValue<number> }) {
  const size = dot.size * useFit();
  const full = useAnimatedStyle(() => ({ opacity: eased(question - 1, question, at.get()) }));
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={round}>
      <View style={[StyleSheet.absoluteFill, styles.empty, round]} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.full, round, full]} />
    </View>
  );
}

const styles = StyleSheet.create({
  dots: {
    position: 'absolute',
    start: 0,
    end: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { opacity: 0.2, backgroundColor: stepLook.ink },
  full: { backgroundColor: stepLook.ink },
});
