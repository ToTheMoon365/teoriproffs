// The card with a question (S07, S12, S15, WP-258), as from the deck of Övning:
// white, on one in the colour of its part and a navy one. Its picture lies at
// the top from edge to edge. Then come what it is about, where that helps, and
// the question. The learner saves or marks it at its upper corner with one tap.
import type { StoredQuestion } from '@teoriproffs/local-store';
import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { AppText } from '../../design/AppText';
import { ContentText } from '../../design/ContentText';
import { useFit } from '../../design/fit';
import { fullLines } from '../../design/lineBreaks';
import { colours, pageMargin } from '../../design/tokens';
import { textIn, type ShownText } from '../../i18n/contentText';
import type { Language } from '../../i18n/languages';

import { CardPicture } from './CardPicture';
import type { Passing } from './passing';
import type { Suit } from './suits';
import type { Turning } from './turnOver';

/** In dp at a fit of 1: the corners of the card, and the air round it for its shadow and the cards under it. */
const size = { round: 28, air: 26 } as const;
/** The lowest card, in navy, as in the deck of Övning. */
const lowest = '#3d4b60';
/** How the two cards under it lean. A card this high leans less than one of the deck, so that its corners stay on the page. */
const leans = ['-2.4deg', '-1.2deg'] as const;

interface QuestionCardProps {
  question: StoredQuestion;
  suit: Suit;
  /** The name of its test area, where that helps. */
  area: ShownText | undefined;
  /** The round tool at its upper corner. */
  corner: ReactNode;
  language: Language;
  passing: Passing;
  /** How it comes out of a card of Övning, as the first question of a session. */
  turning: Turning | undefined;
  /** Tells where it lies: how far down, and how high it is, in dp. */
  onLies: (card: { y: number; height: number }) => void;
  onOpenImage: () => void;
}

export function QuestionCard({
  question,
  suit,
  area,
  corner,
  language,
  passing,
  turning,
  onLies,
  onOpenImage,
}: QuestionCardProps) {
  const fit = useFit();
  const text = textIn(question.text, language);
  const round = { borderRadius: size.round * fit };
  const air = size.air * fit;
  return (
    <View
      onLayout={({ nativeEvent: { layout } }) => {
        onLies(layout);
      }}
      style={{ marginHorizontal: pageMargin * fit, marginVertical: 16 * fit }}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, turning === undefined ? passing.behind : turning.behind]}
      >
        {[lowest, suit.second].map((colour, place) => (
          <View
            key={place}
            style={[
              StyleSheet.absoluteFill,
              round,
              { backgroundColor: colour, transform: [{ rotate: leans[place] ?? '0deg' }] },
            ]}
          />
        ))}
      </Animated.View>
      {/* The phone keeps one picture of the card with its shadow, and moves that. */}
      <Animated.View
        renderToHardwareTextureAndroid
        style={[
          { margin: -air, padding: air },
          turning === undefined ? passing.card : turning.question,
        ]}
      >
        <View style={[styles.card, round]}>
          <CardPicture
            question={question}
            language={language}
            suit={suit}
            round={round.borderRadius}
            onOpen={onOpenImage}
          />
          <View style={[styles.corner, { top: 12 * fit, end: 12 * fit }]}>{corner}</View>
          <View
            style={{
              paddingTop: 14 * fit,
              paddingBottom: 18 * fit,
              paddingHorizontal: 22 * fit,
              gap: 6 * fit,
            }}
          >
            {area === undefined ? null : (
              <ContentText
                language={area.language}
                numberOfLines={2}
                style={[styles.area, { color: suit.look.ink }]}
                testID="question-area"
              >
                {area.text}
              </ContentText>
            )}
            <ContentText
              language={text.language}
              accessibilityRole="header"
              {...fullLines}
              style={styles.question}
            >
              {text.text}
            </ContentText>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

/** A line over the card, such as that the phone has no voice for the language. */
export function CardNotice({ text }: { text: string }) {
  const fit = useFit();
  return (
    <AppText
      accessibilityLiveRegion="polite"
      variant="muted"
      style={{ marginTop: 4 * fit, marginHorizontal: pageMargin * fit }}
      testID="read-aloud-notice"
    >
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colours.surface,
    boxShadow: '0 8px 22px rgba(30, 42, 72, 0.16)',
  },
  corner: { position: 'absolute' },
  area: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
  // So large that all the answers show under it on the phone too.
  question: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '600',
    letterSpacing: -0.1,
    alignSelf: 'stretch',
  },
});
