import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { colours, pageMargin } from '../../design/tokens';

interface WatchWordsProps {
  name: string;
  /** What stands before the name, such as the check of an exam that the learner passed. */
  mark?: ReactNode;
  line: string;
  /** What screen readers hear in place of the name, with what the dial says. */
  spoken?: string;
  shown: Animated.AnimatedInterpolation<number> | Animated.AnimatedMultiplication | Animated.Value;
  testID: string;
}

/** What stands under the stopwatch of Prov (S33, WP-258): one name, and one line about it. */
export function WatchWords({ name, mark, line, spoken, shown, testID }: WatchWordsProps) {
  const fit = useFit();
  return (
    <Animated.View
      style={[styles.words, { paddingHorizontal: pageMargin * fit, opacity: shown }]}
      testID={testID}
    >
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={spoken ?? name}
        style={[styles.name, { gap: 9 * fit }]}
      >
        {mark}
        <AppText
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={styles.title}
          testID={`${testID}-name`}
        >
          {name}
        </AppText>
      </View>
      <AppText style={[styles.line, { marginTop: 4 * fit }]} testID={`${testID}-line`}>
        {line}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  words: { alignItems: 'center' },
  name: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  title: {
    flexShrink: 1,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  line: { color: colours.mutedText, fontSize: 16.5, lineHeight: 24, textAlign: 'center' },
});
