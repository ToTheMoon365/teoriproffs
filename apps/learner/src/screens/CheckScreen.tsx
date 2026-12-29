import type { CheckQuestion, Provision } from '@teoriproffs/content-schema';
import { momentState, optionsInTurn } from '@teoriproffs/core';
import {
  checksBegun,
  recordCheckAnswer,
  uuidV7,
  type Database,
  type InstalledRelease,
  type StoredCheckAnswer,
} from '@teoriproffs/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useWithoutAccount } from '../access/useAccess';
import { checkMinutes } from '../book/book';
import { BookBar, BookTag } from '../book/BookBar';
import { bookColours } from '../book/bookColours';
import { BookFooter } from '../book/BookFooter';
import { BookScene } from '../book/BookScene';
import { Arrival } from '../book/check/Arrival';
import { CheckPicture, isUnseen } from '../book/check/CheckPicture';
import { MomentGate, type OpenMoment } from '../book/MomentGate';
import { BookText } from '../book/read/BookText';
import { day } from '../book/read/looks';
import { stageOf } from '../book/read/spots';
import { SourceTags } from '../book/SourceTags';
import { StateSymbol } from '../book/StateSymbol';
import { useStateWord } from '../book/stateWords';
import { questionShots } from '../book/take/questions';
import { Melt } from '../book/take/StagePicture';
import { ContentImage } from '../content/ContentImage';
import { AppText } from '../design/AppText';
import { RightMark, WrongMark } from '../design/AnswerMarks';
import { ContentText } from '../design/ContentText';
import { fullLines } from '../design/lineBreaks';
import { Fit, useFit } from '../design/fit';
import { answerHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { Pressable } from '../design/Pressable';
import { RisingFeedback } from '../design/RisingFeedback';
import { colours, fontSizes, minTouchSize, pageMargin, partSizes, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { momentSignCounts } from '../signs/signFacts';
import { useStore } from '../store/StoreProvider';
import { useStudyActivity } from '../studyTime/StudyClockProvider';

/** The random bytes of an event ID (UUID version 7). */
const idBytes = 10;

/** A new ID of a check, the same for each of its answers. */
function newCheckId(): string {
  return uuidV7(Date.now(), getRandomBytes(idBytes));
}

/**
 * S41 The check of a moment (SWR-APP-161, SWR-APP-177): the questions of the
 * moment's lesson one at a time, as in practice. After each answer, the
 * feedback rises from the foot, with whether it was right, the explanation
 * of the right answer and its sources, and each answer is stored as a check
 * answer before it shows (SWR-APP-178). The end shows the moment's new state
 * (SWR-APP-163) with what the learner missed, and when a gap remains, offers
 * to read the lesson again and to take the check again. The check goes back
 * to where it started: the lesson or Boken.
 */
export function CheckScreen() {
  const { t } = useTranslation();
  const { moment, from } = useLocalSearchParams<{ moment?: string; from?: string }>();
  const release = useStudyPackage();
  if (release === undefined || moment === undefined) {
    return <MessageScreen message={t('book.missing')} />;
  }
  return (
    <Fit>
      <MomentGate
        release={release}
        momentId={moment}
        target={{ pathname: '/book/check', params: { moment } }}
      >
        {(open) => <Check release={release} open={open} fromLesson={from === 'lesson'} />}
      </MomentGate>
    </Fit>
  );
}

interface CheckProps {
  release: InstalledRelease;
  open: OpenMoment;
  /** Whether the check started from the lesson, to which it then goes back. */
  fromLesson: boolean;
}

/** The questions of a check that begins now. One that the learner takes again has its options in a new order (SWR-APP-298). */
function questionsNow(db: Database, packageId: string, { moment, lesson }: OpenMoment) {
  const turn = checksBegun(db, packageId, moment.id);
  return lesson.check.map((question) => ({
    ...question,
    options: optionsInTurn(question.id, question.options, turn),
  }));
}

function Check({ release, open, fromLesson }: CheckProps) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const fit = useFit();
  const withoutAccount = useWithoutAccount();
  const window = useWindowDimensions();
  const { moment } = open;

  const [questions, setQuestions] = useState(() => questionsNow(db, release.package, open));
  // A moment about road signs goes on to a round of its signs (D-189).
  const [withSigns] = useState(() => momentSignCounts(db, release).has(moment.id));
  const [checkId, setCheckId] = useState(newCheckId);
  useStudyActivity({ package: release.package, activity: 'check', id: checkId });
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | undefined>(undefined);
  const [answers, setAnswers] = useState<readonly StoredCheckAnswer[]>([]);
  const [ended, setEnded] = useState(false);
  const [footerHeight, setFooterHeight] = useState(0);
  const [feedbackHeight, setFeedbackHeight] = useState(0);

  const page = useRef<ScrollViewInstance>(null);
  const still = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [scroll] = useState(() => new Animated.Value(0));
  const [follows] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { y: scroll } } }], { useNativeDriver: true }),
  );
  /** How far up the page is, and whether that hid the picture when the question changed. */
  const up = useRef(0);
  const [unseen, setUnseen] = useState(false);
  useEffect(() => {
    const listener = scroll.addListener(({ value }) => {
      up.current = value;
    });
    return () => {
      scroll.removeListener(listener);
    };
  }, [scroll]);

  const question = questions[index];
  const answer = answers.length > index ? answers[index] : undefined;
  const last = index + 1 >= questions.length;
  /** The pictures of the questions as in the lesson, when each of them has one. */
  const shots = questionShots(questions.map(({ scene }) => scene?.scene));
  const shot = shots?.[index];
  const stage = stageOf(window.width, window.height, insets.top);

  function openProvision(id: string) {
    router.push({ pathname: '/book/provision', params: { id } });
  }

  function submit() {
    if (question === undefined || selected === undefined) return;
    // Stored before the feedback shows, which comes from the stored event.
    const event = recordCheckAnswer(
      db,
      {
        package: release.package,
        moment: moment.id,
        question: question.id,
        answer: selected,
        checkId,
        withoutAccount,
      },
      { now: Date.now(), random: getRandomBytes(idBytes) },
    );
    answerHaptic(event.correct);
    setAnswers([...answers, event]);
  }

  function next() {
    if (last) {
      setEnded(true);
      return;
    }
    setIndex(index + 1);
    setSelected(undefined);
    setUnseen(isUnseen(up.current, stage));
    page.current?.scrollTo({ y: 0, animated: false });
  }

  function again() {
    setCheckId(newCheckId());
    setQuestions(questionsNow(db, release.package, open));
    setIndex(0);
    setSelected(undefined);
    setAnswers([]);
    setEnded(false);
  }

  function readAgain() {
    if (fromLesson) router.back();
    else router.replace({ pathname: '/book/lesson', params: { moment: moment.id } });
  }

  if (ended || question === undefined) {
    return (
      <CheckEnd
        open={open}
        answers={answers}
        provisions={release.provisions}
        onOpenProvision={openProvision}
        onAgain={again}
        onReadAgain={readAgain}
        onPractiseSigns={
          withSigns
            ? () => {
                router.push({ pathname: '/signs/practice', params: { moment: moment.id } });
              }
            : undefined
        }
        onDone={() => {
          router.dismissTo('/book');
        }}
      />
    );
  }

  const text = textIn(question.text, language);
  const shownFeedback = answer === undefined ? 0 : feedbackHeight - footerHeight;
  const bar = (
    <BookBar kind="close" scrolled={false} clear={shot !== undefined}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.segments, { gap: 6 * fit }]}
        testID="check-progress"
      >
        {questions.map((candidate, place) => (
          <View
            key={candidate.id}
            style={[
              styles.segment,
              { height: 6 * fit, borderRadius: 3 * fit },
              place < answers.length && styles.segmentDone,
            ]}
          />
        ))}
      </View>
    </BookBar>
  );
  const asks = (
    <View
      style={{
        paddingHorizontal: pageMargin * fit,
        paddingTop: (shot === undefined ? spacing.m : spacing.s) * fit,
      }}
    >
      <AppText style={styles.label}>
        {t('book.questionOf', { number: index + 1, total: questions.length })}
      </AppText>
      {/* The picture comes first and the question under it, as in the real test (D-181). */}
      {shot === undefined ? (
        <QuestionMedia packageId={release.package} question={question} language={language} />
      ) : null}
      {shot === undefined ? (
        <ContentText
          language={text.language}
          accessibilityRole="header"
          {...fullLines}
          style={[
            styles.question,
            {
              marginTop:
                (question.picture === undefined && question.scene === undefined
                  ? spacing.xs
                  : spacing.m) * fit,
            },
          ]}
        >
          {text.text}
        </ContentText>
      ) : (
        <BookText
          as="question"
          text={text}
          colour={day.title}
          accessibilityRole="header"
          style={{ marginTop: 6 * fit }}
        />
      )}
      <View
        accessibilityRole="radiogroup"
        style={{ marginTop: spacing.m * fit - spacing.xs * fit, gap: spacing.s * fit }}
      >
        {question.options.map((option) => {
          const state =
            answer === undefined
              ? option.id === selected
                ? 'selected'
                : 'open'
              : option.correct
                ? 'right'
                : option.id === answer.answer
                  ? 'wrong'
                  : 'closed';
          return (
            <CheckOption
              key={option.id}
              text={textIn(option.text, language)}
              state={state}
              onPress={
                answer === undefined
                  ? () => {
                      setSelected(option.id);
                    }
                  : undefined
              }
              testID={`check-option-${option.id}`}
            />
          );
        })}
      </View>
    </View>
  );
  return (
    <View style={[styles.screen, { direction }]} testID="check">
      {shot === undefined ? bar : null}
      <Animated.ScrollView
        ref={page}
        onScroll={follows}
        scrollEventThrottle={16}
        // When the feedback rises, the page glides up, so that the options
        // with the right answer stand above it and not behind it.
        onContentSizeChange={() => {
          if (answer !== undefined) page.current?.scrollToEnd({ animated: !still });
        }}
      >
        {shot === undefined || question.scene === undefined ? null : (
          <CheckPicture
            shot={shot}
            next={shots?.[index + 1]}
            alt={textIn(question.scene.alt, language)}
            width={window.width}
            height={stage}
            top={insets.top + 34 * fit}
            scroll={scroll}
            unseen={unseen}
            still={still}
          />
        )}
        {shot === undefined ? (
          asks
        ) : (
          <Arrival key={index} still={still || index === 0}>
            {asks}
          </Arrival>
        )}
        {/* The room that the feedback takes. A browser would not notice a padding that grows. */}
        <View style={{ height: spacing.l * fit + Math.max(0, shownFeedback) }} />
      </Animated.ScrollView>
      {shot === undefined ? null : (
        <>
          {/* What scrolls up fades away under the bar. */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.over,
              {
                opacity: scroll.interpolate({
                  inputRange: [stage * 0.1, stage * 0.42],
                  outputRange: [0, 1],
                  extrapolate: 'clamp',
                }),
              },
            ]}
          >
            <Melt
              colour={day.ground}
              width={window.width}
              top={0}
              deep={insets.top + 76 * fit}
              stops={underBar}
            />
          </Animated.View>
          <View style={styles.over} pointerEvents="box-none">
            {bar}
          </View>
        </>
      )}
      {answer === undefined ? null : (
        <RisingFeedback
          key={`feedback-${String(index)}`}
          onHeight={setFeedbackHeight}
          style={[
            styles.feedback,
            answer.correct ? styles.feedbackRight : styles.feedbackWrong,
            {
              paddingBottom: footerHeight,
              borderTopStartRadius: spacing.l * fit,
              borderTopEndRadius: spacing.l * fit,
            },
          ]}
          testID="check-feedback"
        >
          {/* With a large text size, the feedback scrolls in at most half the screen. */}
          <ScrollView
            style={{ maxHeight: window.height / 2 }}
            contentContainerStyle={{
              paddingTop: spacing.l * fit - spacing.xs * fit,
              paddingHorizontal: pageMargin * fit,
            }}
          >
            <View accessibilityLiveRegion="polite" style={[styles.feedbackHead, { gap: 10 * fit }]}>
              {answer.correct ? <RightMark /> : <WrongMark />}
              <AppText
                accessibilityRole="header"
                style={[
                  styles.feedbackTitle,
                  { color: answer.correct ? colours.correct : colours.incorrect },
                ]}
              >
                {answer.correct ? t('book.right') : t('book.notQuite')}
              </AppText>
            </View>
            <Explanation question={question} language={language} />
            <SourceTags
              sources={question.sources}
              provisions={release.provisions}
              onOpen={openProvision}
              onFeedback
            />
          </ScrollView>
        </RisingFeedback>
      )}
      <View
        onLayout={(event) => {
          setFooterHeight(event.nativeEvent.layout.height);
        }}
      >
        {answer === undefined ? (
          <BookFooter
            label={t('practice.answer')}
            disabled={selected === undefined}
            feel="none"
            onPress={submit}
            testID="check-answer"
          />
        ) : (
          <BookFooter
            label={last ? t('book.seeResult') : t('practice.next')}
            onPress={next}
            onFeedback
            testID="check-next"
          />
        )}
      </View>
    </View>
  );
}

/** How much of the page lies over the words under the bar, from the top of the phone down. */
const underBar = [
  [0, 1],
  [0.62, 0.94],
  [0.82, 0.5],
  [1, 0],
] as const;

/** The explanation of the right answer of a check question. */
function Explanation({ question, language }: { question: CheckQuestion; language: Language }) {
  const fit = useFit();
  const explanation = textIn(question.explanation, language);
  return (
    <ContentText
      language={explanation.language}
      style={{ marginTop: spacing.s * fit }}
      testID="check-explanation"
    >
      {explanation.text}
    </ContentText>
  );
}

/** The picture or the scene of a check question, if it has one. A scene shows its text alternative until the scenes move. */
function QuestionMedia({
  packageId,
  question,
  language,
}: {
  packageId: string;
  question: CheckQuestion;
  language: Language;
}) {
  const fit = useFit();
  const card = [
    styles.media,
    {
      marginTop: spacing.m * fit - spacing.xs * fit,
      borderRadius: 20 * fit,
      padding: spacing.m * fit,
    },
  ];
  if (question.picture !== undefined) {
    return (
      <View style={[card, styles.picture]}>
        <ContentImage
          packageId={packageId}
          file={question.picture.file}
          alt={textIn(question.picture.alt, language)}
          style={[styles.image, { height: 108 * fit }]}
        />
      </View>
    );
  }
  if (question.scene !== undefined) {
    return (
      <BookScene
        scene={question.scene.scene}
        alt={textIn(question.scene.alt, language)}
        marginTop={spacing.m * fit - spacing.xs * fit}
      />
    );
  }
  return null;
}

/** How an answer option of a check shows: before an answer, chosen, and after it. */
type OptionState = 'open' | 'selected' | 'right' | 'wrong' | 'closed';

interface CheckOptionProps {
  text: { text: string; language: Language };
  state: OptionState;
  /** Chooses the option, until the learner has answered. */
  onPress: (() => void) | undefined;
  testID: string;
}

/**
 * An answer option of a check. After the answer, the right option shows in
 * green with the word Rätt svar, and a wrong answer in red with Ditt svar,
 * each with a symbol, so that the colour is never the only sign.
 */
function CheckOption({ text, state, onPress, testID }: CheckOptionProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const word =
    state === 'right'
      ? t('practice.correctOption')
      : state === 'wrong'
        ? t('practice.yourAnswer')
        : undefined;
  const marked = state === 'right' || state === 'wrong';
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: state === 'selected', disabled: onPress === undefined }}
      accessibilityLabel={word === undefined ? text.text : `${text.text}, ${word}`}
      disabled={onPress === undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        {
          minHeight: 52 * fit,
          gap: spacing.m * fit - spacing.xs * fit,
          borderRadius: 14 * fit,
          paddingVertical: spacing.s * fit,
          paddingHorizontal: (marked || state === 'selected' ? 13 : 14) * fit,
        },
        state === 'selected' && styles.optionSelected,
        state === 'right' && styles.optionRight,
        state === 'wrong' && styles.optionWrong,
        pressed && styles.optionPressed,
      ]}
      testID={testID}
    >
      {state === 'right' ? (
        <RightMark />
      ) : state === 'wrong' ? (
        <WrongMark />
      ) : (
        <Radio chosen={state === 'selected'} />
      )}
      <ContentText language={text.language} style={styles.optionText}>
        {text.text}
      </ContentText>
      {word === undefined ? null : (
        <AppText
          style={[
            styles.optionWord,
            { color: state === 'right' ? colours.correct : colours.incorrect },
          ]}
        >
          {word}
        </AppText>
      )}
    </Pressable>
  );
}

/** The round of an option before the answer, filled at its middle when chosen. */
function Radio({ chosen }: { chosen: boolean }) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.radio,
        { width: 22 * fit, height: 22 * fit, borderRadius: 11 * fit },
        chosen && styles.radioChosen,
      ]}
    >
      {chosen ? (
        <View
          style={[styles.radioDot, { width: 10 * fit, height: 10 * fit, borderRadius: 5 * fit }]}
        />
      ) : null}
    </View>
  );
}

interface CheckEndProps {
  open: OpenMoment;
  answers: readonly StoredCheckAnswer[];
  provisions: readonly Provision[];
  onOpenProvision: (id: string) => void;
  onAgain: () => void;
  onReadAgain: () => void;
  /** Starts a round of the moment's road signs, when the moment is about signs. */
  onPractiseSigns: (() => void) | undefined;
  onDone: () => void;
}

/**
 * The end of a check (SWR-APP-177): the moment's new state as its symbol and
 * its word, how many answers were right, and what the learner missed with
 * the right answer and its sources. With a gap, the button reads the lesson
 * again, and a row takes the check again. After a moment about road signs,
 * Öva skyltarna starts a round of its signs (SWR-APP-285): it is the button
 * once the learner has understood the moment, with Klar as the quiet link
 * over it, and the quiet link while the button reads the lesson again.
 */
function CheckEnd({
  open,
  answers,
  provisions,
  onOpenProvision,
  onAgain,
  onReadAgain,
  onPractiseSigns,
  onDone,
}: CheckEndProps) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const fit = useFit();
  const stateWord = useStateWord();
  const { moment, lesson } = open;
  const state = momentState(answers);
  const right = answers.filter((answer) => answer.correct).length;
  const name = textIn(moment.name, language).text;
  const missed = answers
    .filter((answer) => !answer.correct)
    .map((answer) => lesson.check.find((question) => question.id === answer.question))
    .filter((question) => question !== undefined);
  const count = lesson.check.length;
  const done = { label: t('book.done'), onPress: onDone, testID: 'check-done' };
  const practise =
    onPractiseSigns === undefined
      ? undefined
      : {
          label: t('book.practiseSigns'),
          onPress: onPractiseSigns,
          testID: 'check-practise-signs',
        };
  return (
    <View style={[styles.screen, { direction }]} testID="check-end">
      <BookBar kind="back" scrolled={false}>
        <BookTag />
      </BookBar>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
      >
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={stateWord(state)}
          style={[styles.endTitle, { gap: spacing.m * fit - spacing.xs * fit }]}
        >
          <StateSymbol state={state} size={30} />
          <AppText style={styles.endTitleText}>{stateWord(state)}</AppText>
        </View>
        <AppText style={[styles.endText, { marginTop: spacing.xs * fit }]}>
          {state === 'understood'
            ? t('book.endUnderstood', { total: count, moment: name })
            : t('book.endGap', { right, total: count, moment: name })}
        </AppText>
        {missed.length === 0 ? null : (
          <View
            style={[
              styles.missed,
              {
                marginTop: spacing.m * fit,
                borderRadius: 20 * fit,
                padding: spacing.m * fit,
                gap: spacing.m * fit,
              },
            ]}
            testID="check-missed"
          >
            <AppText style={styles.missedLabel}>{t('book.missed')}</AppText>
            {missed.map((question) => {
              const text = textIn(question.text, language);
              const rightOption = question.options.find((option) => option.correct);
              const rightText =
                rightOption === undefined ? undefined : textIn(rightOption.text, language);
              return (
                <View key={question.id}>
                  <ContentText language={text.language} style={styles.missedQuestion}>
                    {text.text}
                  </ContentText>
                  {rightText === undefined ? null : (
                    <AppText style={[styles.missedAnswer, { marginTop: 6 * fit }]}>
                      <AppText
                        style={styles.missedRight}
                      >{`${t('practice.correctOption')}: `}</AppText>
                      <ContentText language={rightText.language} style={styles.missedAnswer}>
                        {rightText.text}
                      </ContentText>
                    </AppText>
                  )}
                  <SourceTags
                    sources={question.sources}
                    provisions={provisions}
                    onOpen={onOpenProvision}
                  />
                </View>
              );
            })}
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={onAgain}
          style={({ pressed }) => [
            styles.again,
            {
              minHeight: 60 * fit,
              marginTop: spacing.m * fit,
              borderRadius: 16 * fit,
              gap: spacing.m * fit - spacing.xs * fit,
              paddingStart: spacing.m * fit,
              paddingEnd: spacing.m * fit - spacing.xs * fit,
            },
            pressed && styles.againPressed,
          ]}
          testID="check-again"
        >
          <View style={styles.againText}>
            <AppText style={styles.againName}>{t('book.takeAgain')}</AppText>
            <AppText variant="muted">
              {t('book.checkLength', {
                questions: t('practice.questionCount', { count }),
                minutes: checkMinutes(count),
              })}
            </AppText>
          </View>
          <Icon icon={ChevronRight} directional colour={colours.mutedText} size={20} />
        </Pressable>
      </ScrollView>
      {state !== 'understood' ? (
        <BookFooter
          label={t('book.readAgain')}
          onPress={onReadAgain}
          link={practise}
          testID="check-read-again"
        />
      ) : practise === undefined ? (
        <BookFooter {...done} />
      ) : (
        <BookFooter {...practise} link={done} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  over: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
  segments: {
    flex: 1,
    flexDirection: 'row',
  },
  segment: {
    flex: 1,
    backgroundColor: colours.divider,
  },
  segmentDone: {
    backgroundColor: bookColours.line,
  },
  label: {
    color: bookColours.ink,
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  question: {
    fontSize: fontSizes.question,
    fontWeight: '600',
  },
  media: {
    backgroundColor: bookColours.tint,
  },
  picture: {
    alignItems: 'center',
  },
  image: {
    maxWidth: '100%',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: minTouchSize,
    backgroundColor: colours.surface,
    borderWidth: 1,
    borderColor: bookColours.optionEdge,
  },
  optionSelected: {
    borderWidth: 2,
    borderColor: colours.accent,
    backgroundColor: colours.selected,
  },
  optionRight: {
    borderWidth: 2,
    borderColor: colours.correct,
    backgroundColor: colours.correctBackground,
  },
  optionWrong: {
    borderWidth: 2,
    borderColor: colours.incorrect,
    backgroundColor: colours.incorrectBackground,
  },
  optionPressed: {
    backgroundColor: colours.pressed,
  },
  optionText: {
    flex: 1,
  },
  optionWord: {
    fontSize: partSizes.source,
    fontWeight: '600',
  },
  radio: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colours.border,
  },
  radioChosen: {
    borderColor: colours.accent,
  },
  radioDot: {
    backgroundColor: colours.accent,
  },
  feedback: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    boxShadow: '0 -6px 18px rgba(30, 42, 59, 0.08)',
  },
  feedbackRight: {
    backgroundColor: colours.correctBackground,
  },
  feedbackWrong: {
    backgroundColor: colours.incorrectBackground,
  },
  feedbackHead: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feedbackTitle: {
    fontSize: fontSizes.question,
    fontWeight: '600',
  },
  endTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  endTitleText: {
    flexShrink: 1,
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  endText: {
    color: colours.mutedText,
  },
  missed: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  missedLabel: {
    color: bookColours.ink,
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  missedQuestion: {
    fontWeight: '600',
  },
  missedAnswer: {
    fontSize: partSizes.moment,
  },
  missedRight: {
    color: colours.correct,
    fontSize: partSizes.moment,
    fontWeight: '600',
  },
  again: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  againPressed: {
    backgroundColor: colours.pressed,
  },
  againText: {
    flex: 1,
    minWidth: 0,
  },
  againName: {
    fontWeight: '600',
  },
});
