import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LayoutAnimationConfig } from 'react-native-reanimated';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { VerdictMark } from '../exam/VerdictMark';

/** The line under the title of a step. It says what matters now: what the step is for, what went wrong, or that it went well. */
export interface StepLine {
  text: ReactNode;
  tone?: 'calm' | 'good' | 'wrong';
  /** Tells one line from another, so that a new one comes in softly. */
  key?: string | undefined;
  testID?: string | undefined;
}

/** In ms: another line comes in. */
const comesIn = 220;

/** The words of a step of the way in (WP-258): a title and a line, in the middle. They keep the room of two lines, so that nothing under them moves. */
export function StepWords({
  title,
  line: { text, tone = 'calm', key, testID: lineID },
  high,
  testID,
}: {
  title: string;
  line: StepLine;
  high: number;
  testID: string;
}) {
  const fit = useFit();
  return (
    <View style={{ minHeight: high }}>
      <AppText
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={styles.title}
        testID={`${testID}-title`}
      >
        {title}
      </AppText>
      <LayoutAnimationConfig skipEntering>
        <Animated.View
          key={key ?? tone}
          entering={FadeIn.duration(comesIn)}
          style={[styles.says, { gap: 7 * fit }]}
        >
          {tone === 'good' ? <VerdictMark passed size={20} /> : null}
          <AppText
            accessibilityLiveRegion={tone === 'calm' ? 'none' : 'polite'}
            // Lines of much the same length, so that no word stands alone on the last one.
            textBreakStrategy="balanced"
            lineBreakStrategyIOS="push-out"
            style={[styles.line, styles[tone]]}
            testID={lineID ?? `${testID}-line`}
          >
            {text}
          </AppText>
        </Animated.View>
      </LayoutAnimationConfig>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '600',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  says: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  line: { flexShrink: 1, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  calm: { color: colours.mutedText },
  good: { color: colours.correct, fontWeight: '600' },
  wrong: { color: colours.incorrect, fontWeight: '600' },
});
