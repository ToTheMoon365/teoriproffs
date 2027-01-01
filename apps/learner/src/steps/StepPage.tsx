// A step of the way in (WP-258): the sign-in with its code, and the change of
// the address. One thing at a time stands in the middle of the sky of Home: the
// thing that the step is about, its words, and what the learner does, over the
// one green button and at most one quiet way.
//
// With the keyboard open, the button rides on it, and the rest goes up only as
// far as it must. The thing gives way to the words, and never to what the
// learner writes.
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFit } from '../design/fit';
import { pageMargin } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { eased } from '../part/eased';
import { rooms } from '../part/rooms';

import { StepBack } from './StepBack';
import { StepFoot } from './StepFoot';
import { stepLayout } from './stepLayout';
import { aside, thingInRoom, thingShown, wordsShown } from './stepMotion';
import { StepWords, type StepLine } from './StepWords';
import { useRide } from './useRide';

interface StepPageProps {
  /** Draws the thing of the step in the middle of a room so high, in dp. */
  thing: (high: number) => ReactNode;
  title: string;
  line: StepLine;
  /** What the learner does. */
  children: ReactNode;
  button: ReactNode;
  quiet: ReactNode;
  /** Whether the quiet way rides on the keyboard with the button. */
  quietRides?: boolean;
  onBack: () => void;
  /** What screen readers call the round button, when that is not back. */
  backLabel?: string | undefined;
  /** How far the step has come in over the one before, and how far it has left for the next, from 0 to 1. */
  arrive?: SharedValue<number> | undefined;
  leave?: SharedValue<number> | undefined;
  /** How far the ways out of the step have gone, once it has nothing more to do. */
  away?: SharedValue<number> | undefined;
  /** Whether its button waits for the way in to begin, under that of the step before, which is still busy. */
  buttonWaits?: boolean;
  testID: string;
}

export function StepPage({
  thing,
  title,
  line,
  children,
  button,
  quiet,
  quietRides = false,
  onBack,
  backLabel,
  arrive,
  leave,
  away,
  buttonWaits = false,
  testID,
}: StepPageProps) {
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const { direction } = useLanguage();
  const still = useReducedMotion();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const layout = stepLayout(screen, bars, fit, fontScale);
  const { thing: room, foot } = layout;
  const under = bars.top + 6 * fit;
  const here = useSharedValue(1);
  const { keyboard, begins, ends, scrolled, lift, shift } = useRide({
    height: screen.height,
    foot,
    quiet: layout.quiet,
    bar: bars.bottom,
    top: layout.top + 40 * fit,
    // The button of the step before stands lower, and goes up as this one comes.
    quietRides: quietRides ? (arrive ?? here) : undefined,
  });
  const side = (still ? 0 : aside * fit) * (direction === 'rtl' ? -1 : 1);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.set(event.contentOffset.y);
  });
  const goesUp = useAnimatedStyle(() => ({ transform: [{ translateY: -shift.get() }] }));
  const thingStyle = useAnimatedStyle(() => {
    const size = Math.min(1, Math.max(0, (room.y + room.high - shift.get() - under) / room.high));
    const came = arrive?.get() ?? 1;
    return {
      opacity: thingShown(came, leave?.get() ?? 0) * thingInRoom(size),
      transform: [
        { translateY: ((1 - size) * room.high) / 2 },
        { scale: size * (still ? 1 : 0.9 + 0.1 * eased(0.1, 1, came)) },
      ],
    };
  });
  const wordsStyle = useAnimatedStyle(() => {
    const far = 1 - (arrive?.get() ?? 1) - (leave?.get() ?? 0);
    return { opacity: wordsShown(far), transform: [{ translateX: far * side }] };
  });
  const waysStyle = useAnimatedStyle(() => ({ opacity: 1 - (away?.get() ?? 0) }));
  // One of the two steps that change places has the green button, from the first moment to the last.
  const buttonStyle = useAnimatedStyle(() => ({
    opacity: (leave?.get() ?? 0) > 0 || (buttonWaits && arrive?.get() === 0) ? 0 : 1,
  }));
  const quietStyle = useAnimatedStyle(() => ({
    opacity:
      wordsShown(1 - (arrive?.get() ?? 1) - (leave?.get() ?? 0)) *
      (quietRides ? 1 : 1 - Math.min(1, keyboard.get() / (120 * fit))),
  }));

  return (
    <View style={[styles.step, { direction }]} testID={testID}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        alwaysBounceVertical={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: room.y, paddingBottom: foot }}
      >
        <Animated.View style={goesUp}>
          <Animated.View
            pointerEvents="none"
            renderToHardwareTextureAndroid
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.thing, { height: room.high }, thingStyle]}
          >
            {thing(room.high)}
          </Animated.View>
          <Animated.View
            renderToHardwareTextureAndroid
            style={[
              {
                paddingTop: rooms.dots * fit,
                paddingHorizontal: pageMargin * fit,
                paddingBottom: 12 * fit,
              },
              wordsStyle,
            ]}
          >
            <StepWords title={title} line={line} high={layout.wordsHigh} testID={testID} />
            <View
              style={{ marginTop: layout.under }}
              onLayout={({ nativeEvent: { layout: does } }: LayoutChangeEvent) => {
                const from = room.y + room.high + does.y;
                begins.set(from);
                ends.set(from + does.height);
              }}
            >
              {children}
            </View>
          </Animated.View>
        </Animated.View>
      </Animated.ScrollView>
      <StepFoot
        lift={lift}
        button={
          <Animated.View style={waysStyle}>
            <Animated.View style={buttonStyle}>{button}</Animated.View>
          </Animated.View>
        }
        quiet={
          <Animated.View style={waysStyle}>
            <Animated.View style={quietStyle}>{quiet}</Animated.View>
          </Animated.View>
        }
      />
      <Animated.View style={[styles.top, waysStyle]} pointerEvents="box-none">
        <StepBack label={backLabel} onPress={onBack} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flex: 1 },
  thing: { alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', top: 0, start: 0, end: 0 },
});
