import { memo } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { colours, pageMargin } from '../../design/tokens';
import type { InFrontWays } from '../../part/inFrontWays';
import type { InFrontValues } from '../../part/useInFront';

import type { StepInRow } from './stepsInRow';

/** What a step of today is called, and how long it takes or how it went (S32, WP-258). The words of the next one come as it comes forward. */
export const StepWords = memo(function StepWords({
  step,
  index,
  inFront,
  values: { at, words, all },
  ways,
  height,
}: {
  step: StepInRow;
  /** Its place in the row, and whether it is in front. */
  index: number;
  inFront: boolean;
  values: InFrontValues;
  ways: InFrontWays;
  height: number;
}) {
  const fit = useFit();
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden={!inFront}
      importantForAccessibility={inFront ? 'auto' : 'no-hide-descendants'}
      style={[
        styles.words,
        {
          height,
          paddingHorizontal: pageMargin * fit,
          opacity: Animated.multiply(
            Animated.multiply(Animated.subtract(index, at).interpolate(ways.words), words),
            all,
          ),
        },
      ]}
    >
      <AppText
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={styles.name}
        testID={inFront ? 'plan-step-name' : undefined}
      >
        {step.name}
      </AppText>
      <AppText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[styles.line, step.kind === 'done' && { color: step.ink, fontWeight: '600' }]}
        testID={inFront ? 'plan-step-line' : undefined}
      >
        {step.line}
      </AppText>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  words: { position: 'absolute', top: 0, start: 0, end: 0, alignItems: 'center' },
  name: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '600',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  line: { color: colours.mutedText, fontSize: 16, lineHeight: 23, textAlign: 'center' },
});
