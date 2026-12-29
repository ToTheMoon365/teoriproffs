// S41 The end of a check as the last page of its chapter (SWR-APP-177, D-242). The car
// drives off once the learner has understood the moment. Until then it stands still as on
// the cover of the lesson, over what the learner missed.
import type { CheckQuestion, Provision } from '@teoriproffs/content-schema';
import type { MomentState } from '@teoriproffs/core';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { RightMark } from '../../design/AnswerMarks';
import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { Pressable } from '../../design/Pressable';
import { fontSizes, minTouchSize, pageMargin, spacing } from '../../design/tokens';
import { textIn, type ShownText } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import { BookBar } from '../BookBar';
import { BookText } from '../read/BookText';
import { day } from '../read/looks';
import { SourceBox } from '../read/SourceBox';
import { StateSymbol } from '../StateSymbol';
import type { Shot, Take } from '../take/take';

import { Arrival } from './Arrival';
import { usePageScroll } from './pageScroll';
import { PicturePage } from './PicturePage';

export function EndPage({
  picture,
  over,
  state,
  word,
  line,
  missed,
  provisions,
  onOpenProvision,
  again,
  footer,
}: {
  picture: { take: Take; shot: Shot; first: Shot | undefined };
  /** The title of the lesson. */
  over: ShownText;
  state: MomentState;
  /** The state in words, and how many answers were right. */
  word: string;
  line: string;
  missed: readonly CheckQuestion[];
  provisions: readonly Provision[];
  onOpenProvision: (id: string) => void;
  again: { label: string; length: string; onPress: () => void };
  footer: ReactNode;
}) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const fit = useFit();
  const still = useReducedMotion();
  const scroll = usePageScroll();
  return (
    <View style={[styles.screen, { direction }]} testID="check-end">
      <View style={styles.page}>
        <PicturePage
          picture={picture}
          bar={<BookBar kind="back" scrolled={false} clear />}
          scroll={scroll}
          still={still}
        >
          <Arrival still={still}>
            <View
              style={{
                paddingHorizontal: pageMargin * fit,
                paddingTop: spacing.s * fit,
                paddingBottom: spacing.xl * fit,
              }}
            >
              <AppText style={styles.over}>{over.text}</AppText>
              <View
                accessible
                accessibilityRole="header"
                accessibilityLabel={word}
                style={[styles.title, { gap: 13 * fit, marginTop: 4 * fit }]}
              >
                <StateSymbol state={state} size={30} />
                <BookText
                  as="part"
                  text={{ text: word, language }}
                  colour={day.title}
                  style={styles.word}
                />
              </View>
              <BookText
                as="words"
                text={{ text: line, language }}
                colour={day.text}
                style={{ marginTop: 8 * fit }}
              />
              {missed.length === 0 ? null : (
                <View style={{ marginTop: 36 * fit }} testID="check-missed">
                  <BookText
                    as="step"
                    text={{ text: t('book.missed'), language }}
                    colour={day.title}
                    accessibilityRole="header"
                  />
                  {missed.map((question) => (
                    <Missed
                      key={question.id}
                      question={question}
                      provisions={provisions}
                      onOpenProvision={onOpenProvision}
                    />
                  ))}
                </View>
              )}
              <View style={[styles.again, { gap: 14 * fit, marginTop: 34 * fit }]}>
                <Pressable
                  accessibilityRole="button"
                  onPress={again.onPress}
                  style={({ pressed }) => [
                    styles.box,
                    {
                      minHeight: minTouchSize * fit,
                      gap: 9 * fit,
                      borderRadius: 15 * fit,
                      paddingStart: 13 * fit,
                      paddingEnd: 16 * fit,
                      backgroundColor: pressed ? day.boxPressed : day.box,
                    },
                  ]}
                  testID="check-again"
                >
                  <Icon icon={RotateCcw} colour={day.ink} size={18} />
                  <AppText style={styles.boxLabel}>{again.label}</AppText>
                </Pressable>
                <AppText style={styles.quiet}>{again.length}</AppText>
              </View>
            </View>
          </Arrival>
        </PicturePage>
      </View>
      {footer}
    </View>
  );
}

/** A question that the learner missed, with its right answer and its sources. */
function Missed({
  question,
  provisions,
  onOpenProvision,
}: {
  question: CheckQuestion;
  provisions: readonly Provision[];
  onOpenProvision: (id: string) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const right = question.options.find((option) => option.correct);
  const answer = right === undefined ? undefined : textIn(right.text, language);
  return (
    <View style={{ marginTop: 24 * fit }}>
      <BookText
        as="row"
        text={textIn(question.text, language)}
        colour={day.title}
        style={styles.asked}
      />
      {answer === undefined ? null : (
        <View style={[styles.answer, { gap: 11 * fit, marginTop: 10 * fit }]}>
          <View style={{ marginTop: 2.5 * fit }}>
            <RightMark />
          </View>
          <BookText
            as="row"
            text={answer}
            colour={day.text}
            accessibilityLabel={`${t('practice.correctOption')}: ${answer.text}`}
            style={styles.answerWords}
          />
        </View>
      )}
      <SourceBox
        sources={question.sources}
        provisions={provisions}
        onOpenProvision={onOpenProvision}
        look={day}
        over={16}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: day.ground,
  },
  page: {
    flex: 1,
  },
  over: {
    color: day.ink,
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  word: {
    flexShrink: 1,
  },
  asked: {
    fontWeight: '600',
  },
  answer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  answerWords: {
    flex: 1,
  },
  again: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  boxLabel: {
    color: day.ink,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  quiet: {
    color: day.quiet,
    fontSize: 14,
    lineHeight: 20,
  },
});
