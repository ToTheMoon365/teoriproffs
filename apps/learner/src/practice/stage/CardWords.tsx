// What stands under the deck of Övning (S43, WP-258): the name of the card in
// front, and one line about it. The words of the next card come as it comes
// forward, and the phone does that by itself.
import { memo } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { colours, pageMargin } from '../../design/tokens';
import type { ShownText } from '../../i18n/contentText';

import type { DeckValues } from './useDeck';

/** The words go out before those of the next card come in. */
const showing = {
  inputRange: [-0.5, -0.08, 0.08, 0.5],
  outputRange: [0, 1, 1, 0],
  extrapolate: 'clamp',
} as const;

interface CardWordsProps {
  name: ShownText;
  line: string;
  /** What screen readers hear for the name, with the figure on the card. */
  spoken: string;
  /** Its place in the deck, and whether it is in front. */
  index: number;
  inFront: boolean;
  values: DeckValues;
}

export const CardWords = memo(function CardWords({
  name,
  line,
  spoken,
  index,
  inFront,
  values: { at, words },
}: CardWordsProps) {
  const fit = useFit();
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden={!inFront}
      importantForAccessibility={inFront ? 'auto' : 'no-hide-descendants'}
      style={[
        styles.words,
        {
          paddingHorizontal: pageMargin * fit,
          opacity: Animated.multiply(Animated.subtract(index, at).interpolate(showing), words),
        },
      ]}
    >
      <ContentText
        language={name.language}
        accessibilityRole="header"
        accessibilityLabel={spoken}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={styles.name}
        testID={inFront ? 'practice-card' : undefined}
      >
        {name.text}
      </ContentText>
      <AppText
        style={[styles.line, { marginTop: 4 * fit }]}
        testID={inFront ? 'practice-card-line' : undefined}
      >
        {line}
      </AppText>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  words: { ...StyleSheet.absoluteFill, alignItems: 'center' },
  name: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  line: { color: colours.mutedText, fontSize: 16.5, lineHeight: 24, textAlign: 'center' },
});
