// An answer option of a question in its part's colours (D-175), of which the
// learner selects exactly one (SWR-APP-003). The selected option takes the
// part's colour; after the answer, the right option shows in green with Rätt
// svar and a wrong answer in red with Ditt svar, each with a symbol
// (SWR-APP-005).
import type { AnswerOption } from '@teoriproffs/content-schema';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ContentImage } from '../content/ContentImage';
import { RightMark, WrongMark } from '../design/AnswerMarks';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, minTouchSize } from '../design/tokens';
import type { PartColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';

export type OptionState = 'open' | 'chosen' | 'right' | 'wrong' | 'closed';

/**
 * How an option stands before the learner has answered, and once the answer
 * shows: the right one, the learner's wrong one, or closed.
 */
export function answerState(
  option: AnswerOption,
  {
    selected,
    answered,
    revealed = false,
  }: {
    selected: string | undefined;
    answered: string | undefined;
    /** Whether the answer shows although the learner gave none, as in the review of an exam (S15). */
    revealed?: boolean;
  },
): OptionState {
  if (answered === undefined && !revealed) return option.id === selected ? 'chosen' : 'open';
  if (option.correct) return 'right';
  return option.id === answered ? 'wrong' : 'closed';
}

export function AnswerCard({
  packageId,
  option,
  language,
  look,
  state,
  onSelect,
}: {
  packageId: string;
  option: Pick<AnswerOption, 'id' | 'text' | 'image'>;
  language: Language;
  look: PartColours;
  state: OptionState;
  onSelect: (optionId: string) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const text = option.text === undefined ? undefined : textIn(option.text, language);
  const image = option.image === undefined ? undefined : textIn(option.image.alt, language);
  const word =
    state === 'right'
      ? t('practice.correctOption')
      : state === 'wrong'
        ? t('practice.yourAnswer')
        : undefined;
  const marked = state === 'chosen' || state === 'right' || state === 'wrong';
  const answered = state === 'right' || state === 'wrong' || state === 'closed';
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={[image?.text, text?.text, word]
        .filter((part) => part !== undefined)
        .join(', ')}
      accessibilityState={{ checked: state === 'chosen' || state === 'wrong', disabled: answered }}
      disabled={answered}
      onPress={() => {
        onSelect(option.id);
      }}
      style={({ pressed }) => [
        styles.option,
        {
          minHeight: 60 * fit,
          gap: 12 * fit,
          borderRadius: 16 * fit,
          paddingVertical: 12 * fit,
          paddingHorizontal: (marked ? 13.5 : 14) * fit,
          borderWidth: marked ? 2 : 1.5,
        },
        state === 'chosen' && { borderColor: look.line, backgroundColor: look.tint },
        state === 'right' && styles.right,
        state === 'wrong' && styles.wrong,
        pressed && state === 'open' && styles.pressed,
      ]}
      testID={`option-${option.id}`}
    >
      {state === 'right' ? (
        <RightMark testID={`option-${option.id}-right`} />
      ) : state === 'wrong' ? (
        <WrongMark testID={`option-${option.id}-wrong`} />
      ) : (
        <View
          style={[
            styles.radio,
            {
              width: 22 * fit,
              height: 22 * fit,
              borderRadius: 11 * fit,
              borderWidth: (state === 'chosen' ? 6.5 : 2) * fit,
            },
            state === 'chosen' && { borderColor: look.ink },
          ]}
          testID={`option-${option.id}-${state}`}
        />
      )}
      <View style={[styles.content, { gap: 4 * fit }]}>
        {option.image === undefined ? null : (
          <ContentImage
            packageId={packageId}
            file={option.image.file}
            alt={image}
            style={styles.optionImage}
            testID={`option-${option.id}-image`}
          />
        )}
        {text === undefined ? null : (
          <ContentText language={text.language} style={styles.optionText}>
            {text.text}
          </ContentText>
        )}
      </View>
      {word === undefined ? null : (
        <AppText
          style={[styles.word, { color: state === 'right' ? colours.correct : colours.incorrect }]}
        >
          {word}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: minTouchSize,
    backgroundColor: colours.surface,
    borderColor: '#e3ddd3',
  },
  right: {
    borderColor: colours.correct,
    backgroundColor: colours.correctBackground,
  },
  wrong: {
    borderColor: colours.incorrect,
    backgroundColor: colours.incorrectBackground,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  radio: {
    borderColor: '#b9b2a6',
    backgroundColor: colours.surface,
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  optionText: {
    fontSize: fontSizes.body,
    lineHeight: 23,
    alignSelf: 'stretch',
  },
  optionImage: {
    width: '50%',
    maxWidth: 160,
  },
  word: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
});
