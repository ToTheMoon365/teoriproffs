import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useFit } from '../design/fit';
import { partColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';

import { pillHeight } from './DrivePill';

/** How high the line is, and how far it is from one step to the next, in dp. */
const sizes = { high: 5, gap: 5 };

interface StepLineProps {
  count: number;
  /** The step that shows now, and whether the last one is over. */
  step: number;
  over: boolean;
  /** For how long the step lasts, in seconds, or undefined until the scene has said it. */
  lasts: number | undefined;
  plays: boolean;
  /** Goes up by one each time that the learner goes to a step, which then begins again. */
  jumps: number;
  /** Whether nothing moves, so that the step that shows is full at once (SYS-194). */
  still: boolean;
}

/**
 * The line of steps over the film of an introduction (S36, SWR-APP-459): one
 * part for each step, which fills in the colour of Simulator while the step
 * goes on, as the pages of a story do.
 */
export function StepLine({ count, step, over, lasts, plays, jumps, still }: StepLineProps) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const fit = useFit();
  /** How much of the step has gone, from 0 to 1, and which step it is of. */
  const part = useSharedValue(0);
  const of = useRef('');

  useEffect(() => {
    const now = `${String(step)}/${String(jumps)}`;
    const goesOn = of.current === now;
    of.current = now;
    // What is set here reaches the thread that draws a moment later, so whoever
    // asks at once still gets the value of the step before, which is full. A
    // step that begins is therefore told to begin, and only the same one is asked.
    const from = goesOn ? part.get() : 0;
    cancelAnimation(part);
    if (!goesOn) part.set(0);
    if (lasts === undefined || !plays) return;
    const left = (1 - from) * lasts * 1000;
    part.set(
      withTiming(1, { duration: left, easing: Easing.linear, reduceMotion: ReduceMotion.Never }),
    );
  }, [step, jumps, lasts, plays, part]);

  // The whole part comes in from where one begins to read, so that nothing is laid out again on the way.
  const out = direction === 'rtl' ? 100 : -100;
  const comes = useAnimatedStyle(() => ({
    transform: [{ translateX: `${String((1 - part.get()) * out)}%` as const }],
  }));
  const round = { height: sizes.high * fit, borderRadius: (sizes.high / 2) * fit };
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('simulator.introduction.step', { step: step + 1, count })}
      // It takes the place of the teacher's bubble in a drive, so it stands beside the close button.
      style={[styles.line, { height: pillHeight * fit, gap: sizes.gap * fit }]}
      testID="step-line"
    >
      {Array.from({ length: count }, (_, index) => {
        const done = over || index < step || (still && index === step);
        return (
          <View key={index} style={[styles.part, round]}>
            {done ? (
              <View style={[styles.full, round]} testID={`step-${String(index)}-done`} />
            ) : index === step ? (
              <Animated.View style={[styles.full, round, comes]} testID="step-now" />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  part: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.62)',
    boxShadow: '0 1px 4px rgba(16, 22, 32, 0.28)',
    overflow: 'hidden',
  },
  full: {
    width: '100%',
    backgroundColor: partColours.sim.line,
  },
});
