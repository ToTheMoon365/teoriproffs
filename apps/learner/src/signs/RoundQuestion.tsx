// A question of a round of road signs (S19, D-196, WP-258). A new sign stands
// on its post with four names under it (SWR-APP-044), as practice shows its
// options. A sign whose name the learner has had right shows its name with
// four pictures (SWR-APP-045), two in a row, each a tile to press. After the
// answer, the right one stands in green and a wrong choice in red, each with
// its symbol (SWR-APP-046).
import type { SignQuestion } from '@teoriproffs/core';
import type { StoredRoadSign } from '@teoriproffs/local-store';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { RightMark, WrongMark } from '../design/AnswerMarks';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, pageMargin } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { AnswerCard, type OptionState } from '../practice/PartQuestion';

import { SignPicture } from './SignPicture';
import { AskedSign, turnTime } from './stage/AskedSign';
import { move, native } from './stage/useStage';

const look = partColours.signs;

/** How much of the page the sign has, and the least and the most, in dp at a fit of 1. */
const room = { share: 0.31, least: 200, most: 330 } as const;
/** In ms: the words of a question come in once its sign is on its way round. */
const comes = { wait: turnTime * 0.4, time: 300 } as const;

interface RoundQuestionProps {
  question: SignQuestion;
  /** The sign that the question is about. */
  sign: StoredRoadSign;
  /** The four signs to choose from, in the order of the question. */
  choices: readonly StoredRoadSign[];
  /** The content language in which the names show. */
  language: Language;
  selected: string | undefined;
  /** The sign that the learner answered with, once they have answered. */
  chosen: string | undefined;
  onSelect: (signId: string) => void;
}

export function RoundQuestion({
  question,
  sign,
  choices,
  language,
  selected,
  chosen,
  onSelect,
}: RoundQuestionProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const screen = useSafeAreaFrame();
  const name = textIn(sign.name, language);
  const sides = { paddingHorizontal: pageMargin * fit };

  function stateOf(id: string): OptionState {
    if (chosen === undefined) return id === selected ? 'chosen' : 'open';
    if (id === sign.id) return 'right';
    return id === chosen ? 'wrong' : 'closed';
  }

  if (question.direction === 'sign-to-name') {
    const ask = t('signs.round.whatSign');
    return (
      <View testID={`round-${sign.id}`}>
        <AskedSign
          sign={sign}
          width={screen.width}
          height={Math.min(room.most * fit, Math.max(room.least * fit, room.share * screen.height))}
        />
        <AppText
          accessibilityRole="header"
          style={[styles.ask, { marginTop: 16 * fit, marginBottom: 14 * fit }]}
        >
          {ask}
        </AppText>
        <ComesIn key={question.choiceIds.join()}>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={ask}
            style={[sides, { gap: 10 * fit }]}
          >
            {choices.map((choice) => (
              <AnswerCard
                key={choice.id}
                packageId={choice.package}
                option={{ id: choice.id, text: choice.name }}
                language={language}
                look={look}
                state={stateOf(choice.id)}
                onSelect={onSelect}
              />
            ))}
          </View>
        </ComesIn>
      </View>
    );
  }
  return (
    <ComesIn key={question.choiceIds.join()} testID={`round-${sign.id}`} style={sides}>
      <AppText style={[styles.small, { color: look.ink, marginTop: 20 * fit }]}>
        {t('signs.round.whichSign')}
      </AppText>
      <ContentText
        language={name.language}
        accessibilityRole="header"
        style={[styles.ask, { marginTop: 4 * fit }]}
      >
        {name.text}
      </ContentText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={`${t('signs.round.whichSign')} ${name.text}`}
        style={[styles.pictures, { marginTop: 24 * fit, gap: 12 * fit }]}
      >
        {[choices.slice(0, 2), choices.slice(2)].map((row, place) => (
          <View key={place} style={[styles.row, { gap: 12 * fit }]}>
            {row.map((choice, index) => (
              <PictureChoice
                key={choice.id}
                sign={choice}
                number={2 * place + index + 1}
                language={language}
                state={stateOf(choice.id)}
                onSelect={onSelect}
              />
            ))}
          </View>
        ))}
      </View>
    </ComesIn>
  );
}

/** What comes in softly as a question shows. */
function ComesIn({
  children,
  style,
  testID,
}: {
  children: ReactNode;
  style?: ViewStyle;
  testID?: string;
}) {
  const [shown] = useState(() => native(0));
  useEffect(() => {
    const timer = setTimeout(() => {
      move(shown, 1, comes.time).start();
    }, comes.wait);
    return () => {
      clearTimeout(timer);
    };
  }, [shown]);
  return (
    <Animated.View style={[style, { opacity: shown }]} testID={testID}>
      {children}
    </Animated.View>
  );
}

interface PictureChoiceProps {
  sign: StoredRoadSign;
  /** The place of the picture, counted from 1, which screen readers hear until the answer. */
  number: number;
  language: Language;
  state: OptionState;
  onSelect: (signId: string) => void;
}

/**
 * A picture to choose. The name of a sign would tell the answer, so screen
 * readers hear only its number until the learner has answered (SWR-APP-072).
 */
function PictureChoice({ sign, number, language, state, onSelect }: PictureChoiceProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const answered = state === 'right' || state === 'wrong' || state === 'closed';
  const marked = state === 'chosen' || state === 'right' || state === 'wrong';
  const word =
    state === 'right'
      ? t('practice.correctOption')
      : state === 'wrong'
        ? t('practice.yourAnswer')
        : undefined;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={[
        t('signs.round.choice', { number }),
        answered ? textIn(sign.name, language).text : undefined,
        word,
      ]
        .filter((part) => part !== undefined)
        .join(', ')}
      accessibilityState={{ checked: state === 'chosen' || state === 'wrong', disabled: answered }}
      disabled={answered}
      onPress={() => {
        onSelect(sign.id);
      }}
      style={({ pressed }) => [
        styles.choice,
        { height: 158 * fit, borderRadius: 20 * fit, borderWidth: marked ? 2 : 1.5 },
        state === 'chosen' && { borderColor: look.line, backgroundColor: look.tint },
        state === 'right' && styles.right,
        state === 'wrong' && styles.wrong,
        pressed && state === 'open' && styles.pressed,
      ]}
      testID={`option-${sign.id}`}
    >
      <SignPicture sign={sign} room={[104, 104]} testID={`option-${sign.id}-picture`} />
      <View
        style={[
          styles.mark,
          { top: (marked ? 10 : 10.5) * fit, start: (marked ? 10 : 10.5) * fit },
        ]}
      >
        {state === 'right' ? (
          <RightMark testID={`option-${sign.id}-right`} />
        ) : state === 'wrong' ? (
          <WrongMark testID={`option-${sign.id}-wrong`} />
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
            testID={`option-${sign.id}-${state}`}
          />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ask: {
    fontSize: fontSizes.question,
    lineHeight: 27,
    fontWeight: '600',
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  small: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
    textAlign: 'center',
  },
  pictures: {
    flexDirection: 'column',
  },
  row: {
    flexDirection: 'row',
  },
  choice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    borderColor: '#e3ddd3',
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.04)',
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
  mark: {
    position: 'absolute',
  },
  radio: {
    borderColor: '#b9b2a6',
    backgroundColor: colours.surface,
  },
});
