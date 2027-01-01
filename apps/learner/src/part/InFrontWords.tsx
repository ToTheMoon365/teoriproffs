import { memo } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';

import type { InFrontWays } from './inFrontWays';
import { SoftSwap } from './SoftSwap';
import type { InFrontValues } from './useInFront';

const same = (text: string) => text;

/** What the thing in front of a row is called, and one line on it (RingPage, WP-258). The words of the next one come as it comes forward, and words that change give way to each other. */
export const InFrontWords = memo(function InFrontWords({
  name,
  line,
  lines = 1,
  ink,
  index,
  inFront,
  values: { at, words, all },
  ways,
  height,
  testID,
}: {
  name: string;
  line: string;
  /** How many lines it may take. */
  lines?: number;
  /** The colour of the line, where it has a meaning. */
  ink: string | undefined;
  /** Its place in the row, and whether it is in front. */
  index: number;
  inFront: boolean;
  values: InFrontValues;
  ways: InFrontWays;
  height: number;
  testID: string;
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
      <SoftSwap value={name} keyOf={same}>
        {(text) => (
          <AppText
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={styles.name}
            testID={inFront ? `${testID}-name` : undefined}
          >
            {text}
          </AppText>
        )}
      </SoftSwap>
      <SoftSwap value={line} keyOf={same}>
        {(text) => (
          <AppText
            numberOfLines={lines}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            textBreakStrategy="balanced"
            style={[styles.line, ink !== undefined && { color: ink, fontWeight: '600' }]}
            testID={inFront ? `${testID}-line` : undefined}
          >
            {text}
          </AppText>
        )}
      </SoftSwap>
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
