// S31, getting to know a new learner (D-140, SWR-APP-154). It comes once, right
// after the right code of a new account, in place of S03: a welcome, five short
// questions and an end. The learner's own licence card stands in the middle of
// them all (WP-258). It is empty at first, fills in with every answer, and gets
// its check at the end.
//
// Every answer is optional, and Fortsätt without one goes on. Svara senare on
// the welcome and Hoppa över on a question end S31. The first of them opens a
// popup that says why S31 asks, and after it they leave at once (D-141). Back,
// on the screen or the phone, goes from the second question on to the question
// before, and never back to the welcome. The answers are kept on the device as
// they are given.
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  BackHandler,
  Keyboard,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { daysUntil } from '../dates';
import { useFit } from '../design/fit';
import { notificationHaptic } from '../design/haptics';
import { sheetLeaving } from '../design/Sheet';
import { TextField } from '../design/TextField';
import { pageMargin } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { eased } from '../part/eased';
import { QuietWay } from '../part/QuietWay';
import { rooms } from '../part/rooms';
import { MainButton } from '../signIn/MainButton';
import { StepBack } from '../steps/StepBack';
import { StepFoot } from '../steps/StepFoot';
import { stepLayout } from '../steps/stepLayout';
import { stepLook } from '../steps/stepLook';
import { aside, stepTime, stepTo, wordsShown } from '../steps/stepMotion';
import { StepWords } from '../steps/StepWords';
import { useRide } from '../steps/useRide';

import { initialOf, learnerAnswers, nameMaxLength } from './answers';
import { cardPlaces } from './cardPlaces';
import { CardInHand } from './CardInHand';
import { useLearnerOnCard } from './learnerOnCard';
import { LevelChoices } from './LevelChoices';
import { LicenceChoices } from './LicenceChoices';
import { PictureChoices } from './PictureChoices';
import { QuestionDots } from './QuestionDots';
import { TestDay } from './TestDay';
import { WhySheet } from './WhySheet';

/** The pages of S31: the welcome, the five questions and the end. */
const pages = ['welcome', 'name', 'picture', 'licence', 'level', 'test', 'end'] as const;
type Page = (typeof pages)[number];
type Question = Exclude<Page, 'welcome' | 'end'>;
const isQuestion = (page: Page): page is Question => page !== 'welcome' && page !== 'end';
const questions = pages.filter(isQuestion);
/** The first question, which has no way back to the welcome (D-141). */
const first = pages.indexOf('name');
/** The page from which the card shows the licence, and the day of the test. */
const licencePage = pages.indexOf('licence');
const testPage = pages.indexOf('test');
const end = pages.indexOf('end');

/** How the check comes on the card at the end: a little past its size and back. */
const checks = { duration: 400, easing: Easing.out(Easing.back(2.2)) } as const;

function succeed() {
  notificationHaptic(Haptics.NotificationFeedbackType.Success);
}

interface NewLearnerProps {
  /** How far S31 has come in over S03, from 0 to 1. */
  arrive: SharedValue<number>;
  /** Whether S31 is on the screen, or still drawn hidden under S03, and then the phone's Back is not its own. */
  active: boolean;
  /** Whether the end leads on to what the learner came from, such as the offer (S28), and not to Home. */
  goesOn?: boolean;
  /** Called when the welcome is laid out, so that S31 can come in whole. */
  onReady?: () => void;
  /** Ends S31: at the end, or when the learner answers later. */
  onDone: () => void;
}

export function NewLearner({ arrive, active, goesOn = false, onReady, onDone }: NewLearnerProps) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const still = useReducedMotion();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const layout = stepLayout(screen, bars, fit, fontScale);
  const card = cardPlaces(screen, layout, fit);
  const nameField = useRef<ComponentRef<typeof TextInput>>(null);

  // The page that the learner is on, the one that the pages have come to rest at, and where they are on the way.
  const [page, setPage] = useState(0);
  const [rested, setRested] = useState(0);
  const at = useSharedValue(0);
  const learner = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  // The field keeps the name as the learner writes it, also with a space at its end.
  const [name, setName] = useState(learner.name);
  // Its answer is a test without a day, so only this screen knows of it.
  const [notBooked, setNotBooked] = useState(false);
  const check = useSharedValue(0);
  // The popup that says why S31 asks, and the way that opened it. It shows once (D-141).
  const [why, setWhy] = useState<{ open: boolean; leaving: 'later' | 'skip' }>({
    open: false,
    leaving: 'later',
  });
  const [explained, setExplained] = useState(false);
  const refocus = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [heights, setHeights] = useState<Partial<Record<Page, number>>>({});

  const { keyboard, begins, ends, scrolled, lift, shift } = useRide({
    height: screen.height,
    foot: layout.foot,
    quiet: layout.quiet,
    bar: bars.bottom,
    top: layout.top + 40 * fit,
  });

  const ready = heights.welcome !== undefined;
  useEffect(() => {
    if (ready) onReady?.();
  }, [ready, onReady]);
  useEffect(
    () => () => {
      clearTimeout(refocus.current);
    },
    [],
  );

  const go = useCallback(
    (to: number) => {
      setPage(to);
      check.set(
        to === end
          ? withDelay(
              stepTime,
              withTiming(
                1,
                { ...checks, reduceMotion: ReduceMotion.Never },
                (finished?: boolean) => {
                  'worklet';
                  if (finished === true) scheduleOnRN(succeed);
                },
              ),
            )
          : withTiming(0, { duration: checks.duration / 2 }),
      );
      at.set(
        stepTo(to, () => {
          setRested(to);
          if (to === first) nameField.current?.focus();
        }),
      );
    },
    [at, check],
  );

  const finish = useCallback(() => {
    Keyboard.dismiss();
    onDone();
  }, [onDone]);
  const next = () => {
    Keyboard.dismiss();
    if (page < end) go(page + 1);
    else onDone();
  };
  const back = useCallback(() => {
    Keyboard.dismiss();
    if (page > first && page < end) go(page - 1);
  }, [go, page]);

  // Svara senare and Hoppa över: the first time, the popup says why S31 asks.
  const leave = useCallback(
    (leaving: 'later' | 'skip') => {
      Keyboard.dismiss();
      if (explained) {
        finish();
        return;
      }
      setExplained(true);
      setWhy({ open: true, leaving });
    },
    [explained, finish, setWhy],
  );
  /** Svara nu: from the welcome to the first question, and on that the field takes the focus again when the popup has gone out. */
  const answerNow = () => {
    setWhy({ ...why, open: false });
    if (page === 0) go(first);
    else if (page === first) {
      refocus.current = setTimeout(() => {
        nameField.current?.focus();
      }, sheetLeaving);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (!active) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (page > first && page < end) back();
        else if (page === end) finish();
        else leave(page === 0 ? 'later' : 'skip');
        return true;
      });
      return () => {
        subscription.remove();
      };
    }, [active, back, finish, leave, page]),
  );

  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.set(event.contentOffset.y);
  });
  /** From the welcome to the first question, and from the last one to the end, from 0 to 1. */
  const toQuestions = useDerivedValue(() => Math.min(1, Math.max(0, at.get())));
  const toEnd = useDerivedValue(() => Math.min(1, Math.max(0, at.get() - (end - 1))));
  const goesUp = useAnimatedStyle(() => ({ transform: [{ translateY: -shift.get() }] }));
  const comes = useAnimatedStyle(() => ({ opacity: wordsShown(1 - arrive.get()) }));
  const quietStyle = useAnimatedStyle(() => ({
    opacity: wordsShown(1 - arrive.get()) * (1 - Math.min(1, keyboard.get() / (120 * fit))),
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: eased(0.4, 1, at.get() - first) * (1 - eased(0, 0.6, toEnd.get())),
  }));
  const laterStyle = useAnimatedStyle(() => ({ opacity: 1 - eased(0, 0.5, at.get()) }));
  const skipStyle = useAnimatedStyle(() => ({
    opacity: eased(0.5, 1, at.get()) * (1 - eased(0, 0.5, toEnd.get())),
  }));

  const trimmed = name.trim();
  const day = notBooked ? '' : learner.test;
  const onCard = useLearnerOnCard({ name: trimmed, picture: learner.picture, test: day });
  const labelOf = (index: number) =>
    pages[index] === 'welcome'
      ? t('newLearner.start')
      : pages[index] === 'end' && !goesOn
        ? t('newLearner.begins')
        : t('newLearner.next');
  const isLast = page >= testPage;
  const inPage = pages[page] ?? 'welcome';
  const wordsAt = (key: Page) => (isQuestion(key) ? layout.words : card.words);
  const side = (still ? 0 : aside * fit) * (direction === 'rtl' ? -1 : 1);
  const width = screen.width - 2 * pageMargin * fit;

  /** What the card says in words at the end: the licence, and how long is left until the test. */
  const endLine = (): string => {
    const licence = t('welcome.packages.carLicence');
    const days = day === '' ? 0 : daysUntil(day);
    const says =
      day === ''
        ? t('newLearner.endNotBooked', { licence })
        : days === 0
          ? t('newLearner.endToday', { licence })
          : t('newLearner.endBooked', { licence, count: days });
    return `${says} ${t('newLearner.endChange')}`;
  };

  /** What the learner answers with. */
  const answerOf = (key: Question): ReactNode => {
    switch (key) {
      case 'name':
        return (
          <TextField
            alone
            ref={nameField}
            label={t('newLearner.nameLabel')}
            value={name}
            onChangeText={(value) => {
              setName(value);
              learnerAnswers.set({ name: value });
            }}
            placeholder={t('newLearner.nameLabel')}
            maxLength={nameMaxLength}
            autoCapitalize="words"
            autoComplete="given-name"
            autoCorrect={false}
            textContentType="givenName"
            returnKeyType="done"
            onSubmitEditing={next}
            testID="learner-name"
          />
        );
      case 'picture':
        return (
          <PictureChoices
            width={width}
            letter={initialOf(trimmed)}
            chosen={learner.picture}
            onChoose={(picture) => {
              learnerAnswers.set({ picture });
            }}
          />
        );
      case 'licence':
        return (
          <LicenceChoices
            width={width}
            onChoose={(licence) => {
              learnerAnswers.set({ licence });
            }}
          />
        );
      case 'level':
        return (
          <LevelChoices
            chosen={learner.level}
            onChoose={(level) => {
              learnerAnswers.set({ level });
            }}
          />
        );
      case 'test':
        return (
          <TestDay
            day={day}
            notBooked={notBooked}
            onNotBooked={(not) => {
              setNotBooked(not);
              if (not) learnerAnswers.set({ test: '' });
            }}
          />
        );
    }
  };

  return (
    <View style={[styles.step, { direction }]} testID="new-learner">
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        alwaysBounceVertical={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          height: wordsAt(inPage) + (heights[inPage] ?? 0) + layout.foot,
        }}
      >
        <Animated.View
          pointerEvents="box-none"
          style={[StyleSheet.absoluteFill, comes]}
          testID="new-learner-pages"
        >
          <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, goesUp]}>
            <QuestionDots
              at={at}
              count={questions.length}
              top={layout.words - rooms.dots * fit}
              label={
                isQuestion(inPage)
                  ? t('newLearner.question', { question: page, count: questions.length })
                  : undefined
              }
            />
            {pages.map((key, index) =>
              Math.min(Math.abs(index - page), Math.abs(index - rested)) > 1 ? null : (
                <PageView
                  key={key}
                  index={index}
                  at={at}
                  here={index === page}
                  side={side}
                  top={wordsAt(key)}
                  onLayout={({ nativeEvent }) => {
                    const { height } = nativeEvent.layout;
                    setHeights((old) => (old[key] === height ? old : { ...old, [key]: height }));
                  }}
                  testID={`new-learner-${key}`}
                >
                  <StepWords
                    title={
                      key === 'end'
                        ? trimmed === ''
                          ? t('newLearner.endTitlePlain')
                          : t('newLearner.endTitle', { name: trimmed })
                        : key === 'welcome'
                          ? t('newLearner.welcomeTitle')
                          : t(`newLearner.asks.${key}`)
                    }
                    line={{ text: key === 'end' ? endLine() : t(`newLearner.says.${key}`) }}
                    high={layout.wordsHigh}
                    testID={`new-learner-${key}`}
                  />
                  {isQuestion(key) ? (
                    <View
                      style={{ marginTop: layout.under }}
                      onLayout={({ nativeEvent: { layout: does } }) => {
                        if (key !== 'name') return;
                        begins.set(layout.words + does.y);
                        ends.set(layout.words + does.y + does.height);
                      }}
                    >
                      {answerOf(key)}
                    </View>
                  ) : null}
                </PageView>
              ),
            )}
          </Animated.View>
          <CardInHand
            places={card}
            toQuestions={toQuestions}
            toEnd={toEnd}
            shift={shift}
            under={bars.top + 6 * fit}
            check={check}
            {...onCard}
            licence={page >= licencePage ? onCard.licence : undefined}
            test={isLast ? onCard.test : ''}
          />
        </Animated.View>
      </Animated.ScrollView>
      <StepFoot
        lift={lift}
        button={
          <Animated.View style={comes}>
            <MainButton
              label={isLast ? labelOf(end) : t('newLearner.next')}
              spokenLabel={labelOf(page)}
              busyLabel={labelOf(page)}
              busy={false}
              onPress={next}
              handOver={isLast ? toEnd : toQuestions}
              leavingLabel={
                isLast ? (goesOn ? undefined : t('newLearner.next')) : t('newLearner.start')
              }
              testID="new-learner-next"
            />
          </Animated.View>
        }
        quiet={
          <Animated.View style={quietStyle}>
            <Animated.View style={skipStyle} {...shownTo(isQuestion(inPage))}>
              <QuietWay
                look={stepLook}
                label={t('newLearner.skip')}
                onPress={() => {
                  leave('skip');
                }}
                testID="new-learner-skip"
              />
            </Animated.View>
            <Animated.View style={[styles.over, laterStyle]} {...shownTo(page === 0)}>
              <QuietWay
                look={stepLook}
                label={t('newLearner.later')}
                onPress={() => {
                  leave('later');
                }}
                testID="new-learner-later"
              />
            </Animated.View>
          </Animated.View>
        }
      />
      <Animated.View style={[styles.top, backStyle]} {...shownTo(page > first && page < end)}>
        <StepBack onPress={back} />
      </Animated.View>
      <WhySheet
        open={why.open}
        leaving={why.leaving}
        learner={{ ...learner, name: trimmed }}
        onAnswer={answerNow}
        onLeave={() => {
          setWhy({ ...why, open: false });
          finish();
        }}
        onClose={() => {
          setWhy({ ...why, open: false });
        }}
      />
    </View>
  );
}

/** The words of a page and what the learner does there, which change places with those of the next one. Only those of the page in front take touches and are read. */
function PageView({
  index,
  at,
  here,
  side,
  top,
  onLayout,
  testID,
  children,
}: {
  index: number;
  at: SharedValue<number>;
  here: boolean;
  /** How far the words go to the side, in dp. */
  side: number;
  /** How far down on the page they begin. */
  top: number;
  onLayout: (event: LayoutChangeEvent) => void;
  testID: string;
  children: ReactNode;
}) {
  const fit = useFit();
  const style = useAnimatedStyle(() => {
    const far = Math.max(-1, Math.min(1, index - at.get()));
    return { opacity: wordsShown(far), transform: [{ translateX: far * side }] };
  });
  return (
    <Animated.View
      renderToHardwareTextureAndroid
      style={[
        styles.page,
        { top, paddingHorizontal: pageMargin * fit, paddingBottom: 16 * fit },
        style,
      ]}
      onLayout={onLayout}
      {...shownTo(here)}
      testID={testID}
    >
      {children}
    </Animated.View>
  );
}

/** Keeps touches and screen readers from a part while another one shows in its place. */
function shownTo(shown: boolean) {
  return {
    pointerEvents: shown ? ('box-none' as const) : ('none' as const),
    accessibilityElementsHidden: !shown,
    importantForAccessibility: shown ? ('auto' as const) : ('no-hide-descendants' as const),
  };
}

const styles = StyleSheet.create({
  step: { flex: 1 },
  page: { position: 'absolute', start: 0, end: 0 },
  over: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  top: { position: 'absolute', top: 0, start: 0, end: 0 },
});
