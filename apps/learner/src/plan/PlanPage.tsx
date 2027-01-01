// S32 Din plan (D-165 to D-172, WP-258): the learner's own way to the test. It
// follows the learner's data, says what holds now, and never forecasts. One
// thing stands in the middle: the step of today that comes now, in the ring of
// today's minutes. A finger draws the next step into it, and the last one that
// is done. One button starts the step in front.
//
// Round it stand the day of the test, in the corner, and the three ways on: the
// way to the test with its moments, the week, and Framsteg.
import { freeMoments, type MomentState } from '@teoriproffs/core';
import {
  latestChecks,
  lessonOf,
  publishedMoments,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import Calendar from 'lucide-react-native/icons/calendar';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useExplainLock } from '../access/LockProvider';
import { momentLock, progressLock } from '../access/locks';
import { useAccess, useOffer } from '../access/useAccess';
import { checkOutcome, type CheckOutcome } from '../book/book';
import { StateSheet } from '../book/StateSheet';
import { shortDayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';
import { useExamStart } from '../exam/useExamStart';
import { standingOf, type Standing } from '../home/home';
import { planColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { useArrival } from '../part/arrival';
import { BarPill } from '../part/BarPill';
import { Dots } from '../part/Dots';
import { Foot } from '../part/Foot';
import { groundOf } from '../part/ground';
import { reachOf, waysOf } from '../part/inFrontWays';
import { PageBar } from '../part/PageBar';
import { rooms } from '../part/rooms';
import { useCovered } from '../part/useCovered';
import { useReading } from '../part/useFresh';
import { useInFront } from '../part/useInFront';
import { useStore } from '../store/StoreProvider';

import { BookTest } from './BookTest';
import { dayOfNumber, planOfToday, type PlanFacts } from './planFacts';
import { headOf, roadOf, sessionOf, type SessionView } from './planView';
import { planLayout } from './stage/planLayout';
import { beginsAt, useStepsInRow, type StepInRow, type StepToDo } from './stage/stepsInRow';
import { StepStage } from './stage/StepStage';
import { StepWords } from './stage/StepWords';
import { WaysOn, type WayOn } from './stage/WaysOn';
import { useStartStep } from './startStep';
import { TestDaySheet } from './TestDaySheet';
import { useAskStep } from './useAskStep';
import { weekOf, type Week } from './week';
import { useShownTime } from './weekWords';

/** The days back within which the pause names the weekday of the last study, and before them its date. */
const weekdayDays = 6;
const weekdayKeys = [
  'plan.pause.weekday0',
  'plan.pause.weekday1',
  'plan.pause.weekday2',
  'plan.pause.weekday3',
  'plan.pause.weekday4',
  'plan.pause.weekday5',
  'plan.pause.weekday6',
] as const;
/** In ms: by then the page of a way on has covered this one. */
const covered = 700;

interface PageProps {
  release: InstalledRelease;
  facts: PlanFacts;
  week: Week;
}

export function PlanPage({ release }: { release: InstalledRelease }) {
  const db = useStore();
  const offer = useOffer();
  const packageId = release.package;
  const { test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  // Another day of the test is another plan, also while the page stands there.
  const read = useCallback(() => {
    const answers = { ...learnerAnswers.get(), test };
    const facts = planOfToday(db, release, answers, new Date(), offer);
    return facts === undefined ? undefined : { facts, week: weekOf(db, packageId, facts.today, 0) };
  }, [db, release, offer, packageId, test]);
  const plan = useReading(read, { under: true }).facts;
  return plan === undefined ? <NoPlan /> : <Door release={release} {...plan} />;
}

/** Goes back to where the page came from, or to Home. */
function useLeave(): () => void {
  const router = useRouter();
  return () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
}

/** What stands there while the package has no questions in some area, so that it has no plan. */
function NoPlan() {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const fit = useFit();
  const leave = useLeave();
  const look = planColours(0);
  return (
    <View style={[styles.page, { direction }, groundOf(look)]} testID="plan">
      <View style={[StyleSheet.absoluteFill, styles.middle, { padding: pageMargin * fit }]}>
        <AppText variant="muted" style={styles.centred}>
          {t('plan.empty')}
        </AppText>
      </View>
      <PageBar
        look={look}
        title={{ text: t('home.parts.plan'), language }}
        line=""
        onPress={leave}
        testID="plan"
      />
    </View>
  );
}

function Door(page: PageProps) {
  const { width, height } = useSafeAreaFrame();
  const session = sessionOf(page.facts);
  const steps = useStepsInRow(page.facts, page.release.definition.examFormat.questions)(session);
  return (
    <Page
      // The row begins anew on a screen that has turned, and with another step to come.
      key={`${String(width)} ${String(height)} ${steps.map(({ key }) => key).join(' ')}`}
      {...page}
      session={session}
      steps={steps}
    />
  );
}

function Page({
  release,
  facts,
  week,
  session,
  steps,
}: PageProps & { session: SessionView; steps: readonly StepInRow[] }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const access = useAccess();
  const explainLock = useExplainLock();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const leave = useLeave();
  const packageId = release.package;
  const look = planColours(facts.share);
  /** A learner who is provklar without a test day may book the test (SWR-APP-196). */
  const mayBook = facts.plan.provklar && facts.testDay === undefined;
  const last = steps.length - 1;

  const arrival = useArrival();
  const everyStep = { from: 0, to: last };
  const moving = useInFront(() => everyStep, beginsAt(steps), reachOf(screen.width), arrival);
  const { values, front, there, rests, goTo } = moving;
  const layout = planLayout(screen, bars, fit, fontScale, mayBook);
  const [ways] = useState(() => waysOf(screen.width, layout.disc));
  const inFront = steps[front];
  const page = useCovered(covered);

  const start = useStartStep(release, facts.examInProgress, useExamStart(release));
  const { asks, popup } = useAskStep({ release, facts, onStart: start });
  const [opens, setOpens] = useState<'test day' | 'book'>();
  /** The moment done whose state a popup explains, with what its latest check showed. */
  const [explained, setExplained] = useState<{
    moment: string;
    state: MomentState;
    outcome: CheckOutcome;
  }>();
  const [moments] = useState(() => publishedMoments(db, packageId));
  const free = freeMoments(moments);

  /** What a popup says of a step that comes after the one of now, which the learner may still choose (D-170). */
  function noteOf(step: StepToDo): string | undefined {
    const now = steps.find((one): one is StepToDo => one.kind === 'step' && one.first);
    return step.first || now === undefined ? undefined : t('plan.sheet.later', { now: now.name });
  }

  /** What a press on the disc in front opens: why the step is there (D-170), or how it went. */
  function opensOf(step: StepInRow | undefined): (() => void) | undefined {
    if (step === undefined || step.kind === 'end') return undefined;
    if (step.kind === 'step') {
      const isNewExam = step.step.kind === 'exam' && facts.examInProgress === undefined;
      return () => {
        // Every new exam has the same start (SWR-APP-246), and a lock its own popup.
        if (step.locked || isNewExam) start(step.step, noteOf(step));
        else asks(step, noteOf(step));
      };
    }
    const { done } = step;
    if (done.kind === 'check') {
      return () => {
        setExplained({
          moment: done.moment,
          state: done.state,
          outcome: checkOutcome(
            latestChecks(db, packageId).get(done.moment),
            lessonOf(db, packageId, done.moment)?.check ?? [],
          ),
        });
      };
    }
    if (done.activity !== 'exam') return undefined;
    return () => {
      router.push({ pathname: '/exam/review', params: { id: done.id } });
    };
  }

  /** What the button does with the step in front: it starts it, and after one that is done it goes on to the next. */
  function buttonOf(step: StepInRow | undefined): { label: string; onPress: () => void } {
    if (step?.kind === 'step') {
      return {
        label: t(
          step.locked
            ? 'lock.open'
            : facts.examInProgress === undefined
              ? 'home.start'
              : 'exam.continue',
        ),
        onPress: () => {
          start(step.step, noteOf(step));
        },
      };
    }
    if (front === last) return { label: t('plan.session.finished'), onPress: leave };
    return {
      label: t(step?.kind === 'end' ? 'plan.oneMore' : 'plan.page.next'),
      onPress: () => {
        if (rests) goTo(front + 1);
      },
    };
  }

  function openMoment(moment: string, pathname: '/book/lesson' | '/book/check') {
    const target = { pathname, params: { moment } };
    if (momentLock(access, free.has(moment)) === 'open') router.push(target);
    else explainLock({ what: 'moment', target });
  }

  const line = useLine(facts);
  const standing = standingOf(
    facts.answers,
    () => facts.plan.likely,
    release.definition.examFormat,
    useOffer() === 'free tier',
  );
  const waysOn = useWaysOn({
    facts,
    week,
    standing,
    locked: progressLock(access) !== 'open',
    onOpen: page.opens,
  });
  const testDay = facts.testDay === undefined ? undefined : dayOfNumber(facts.testDay);
  const explainedMoment = moments.find(({ id }) => id === explained?.moment);
  const closes = () => {
    setOpens(undefined);
  };
  return (
    <View style={[styles.page, { direction }, page.covered && styles.covered]} testID="plan">
      <View style={[StyleSheet.absoluteFill, groundOf(look)]} pointerEvents="none" />
      <ScrollView
        scrollEnabled={layout.height > screen.height + 1}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ height: layout.height, paddingTop: bars.top + rooms.bar * fit }}
      >
        <View style={{ height: layout.stage }}>
          <StepStage
            steps={steps}
            moving={moving}
            layout={layout}
            width={screen.width}
            look={look}
            today={
              // The test day has no goal (SWR-APP-190).
              session.testDay
                ? undefined
                : {
                    share: Math.min(1, session.studied / Math.max(1, session.goal)),
                    words: t('plan.page.ofGoal', { minutes: session.studied, goal: session.goal }),
                  }
            }
            onFront={rests ? opensOf(inFront) : undefined}
          />
        </View>
        <View style={[styles.dots, { height: rooms.dots * fit }]}>
          {steps.length > 1 ? (
            <Dots count={steps.length} at={values.at} shown={values.words} look={look} />
          ) : null}
        </View>
        <View style={{ height: layout.words }}>
          {steps.slice(there.from, there.to + 1).map((step, index) => (
            <StepWords
              key={step.key}
              step={step}
              index={there.from + index}
              inFront={there.from + index === front}
              values={values}
              ways={ways}
              height={layout.words}
            />
          ))}
        </View>
        <Animated.View
          style={{ height: layout.ways, paddingTop: layout.waysFrom, opacity: values.words }}
        >
          <WaysOn
            look={look}
            ways={waysOn}
            week={week}
            score={standing.kind === 'score' ? standing : undefined}
          />
        </Animated.View>
      </ScrollView>
      <Foot
        over
        look={look}
        {...buttonOf(inFront)}
        testID="plan-start"
        {...(mayBook && {
          quiet: {
            label: t('plan.book.title'),
            onPress: () => {
              setOpens('book');
            },
            testID: 'plan-may-book',
          },
        })}
      />
      <View style={styles.top} pointerEvents="box-none">
        <PageBar
          look={look}
          title={{ text: t('home.parts.plan'), language }}
          line={line}
          onPress={leave}
          testID="plan"
          tools={
            <BarPill
              icon={Calendar}
              label={
                testDay === undefined
                  ? t('plan.page.testDay')
                  : facts.testDay === facts.today
                    ? t('plan.week.today')
                    : shortDayAndMonth(testDay, language)
              }
              onPress={() => {
                setOpens('test day');
              }}
              testID="plan-test-day"
            />
          }
        />
      </View>
      <TestDaySheet open={opens === 'test day'} look={look} onClose={closes} />
      <BookTest
        open={opens === 'book'}
        look={look}
        onClose={closes}
        onDay={() => {
          setOpens('test day');
        }}
      />
      {popup}
      {explained === undefined || explainedMoment === undefined ? null : (
        <StateSheet
          key={explained.moment}
          state={explained.state}
          name={explainedMoment.name}
          outcome={explained.outcome}
          onClosed={() => {
            setExplained(undefined);
          }}
          onLesson={() => {
            setExplained(undefined);
            openMoment(explained.moment, '/book/lesson');
          }}
          onCheck={() => {
            setExplained(undefined);
            openMoment(explained.moment, '/book/check');
          }}
        />
      )}
    </View>
  );
}

/** What holds now, in one line (SWR-APP-194): the test day, the pause, that the learner is provklar, or the days that are left. */
function useLine(facts: PlanFacts): string {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { title, daysLeft, provklarSince, pause } = headOf(facts);
  const date = (day: number) => shortDayAndMonth(dayOfNumber(day), language);
  if (title === 'test day') return t('plan.page.goodLuck');
  if (pause !== undefined) {
    const weekday = weekdayKeys[new Date(pause.lastStudyDay * 86_400_000).getUTCDay()];
    return pause.daysAgo > weekdayDays || weekday === undefined
      ? t('plan.pause.date', { date: date(pause.lastStudyDay) })
      : t(weekday);
  }
  if (title === 'provklar') {
    return t('plan.page.provklar', { date: date(provklarSince ?? facts.today) });
  }
  return title === 'none' ? t('plan.title.none') : t('plan.page.days', { count: daysLeft ?? 0 });
}

/** The way to the test, the week and Framsteg, each with how it stands (SWR-APP-210). */
function useWaysOn({
  facts,
  week,
  standing,
  locked,
  onOpen,
}: {
  facts: PlanFacts;
  week: Week;
  standing: Standing;
  /** Whether Framsteg comes with Hela vägen. */
  locked: boolean;
  /** Runs as the page of a way comes over this one. */
  onOpen: () => void;
}): readonly WayOn[] {
  const { t } = useTranslation();
  const router = useRouter();
  const explainLock = useExplainLock();
  const shown = useShownTime();
  const road = roadOf(facts);
  return [
    {
      id: 'way',
      name: t('plan.page.way'),
      line: t('plan.page.wayLine', { understood: road?.understood ?? 0, total: road?.total ?? 0 }),
      onPress: () => {
        router.push('/plan/way');
        onOpen();
      },
    },
    {
      id: 'week',
      name: t('plan.page.week'),
      line: shown(week.total),
      onPress: () => {
        router.push('/plan/week');
        onOpen();
      },
    },
    {
      id: 'progress',
      name: t('plan.tiles.progress'),
      line:
        standing.kind === 'score'
          ? t('plan.page.score', { expected: standing.expected, scored: standing.scored })
          : standing.kind === 'first'
            ? t(standing.answers === 0 ? 'plan.tiles.first' : 'plan.tiles.firstLeft', {
                count: standing.left,
              })
            : t('plan.tiles.noScore'),
      locked,
      onPress: () => {
        if (locked) explainLock({ what: 'progress', target: { pathname: '/progress' } });
        else router.push('/progress');
      },
    },
  ];
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colours.background },
  covered: { opacity: 0 },
  top: { position: 'absolute', top: 0, start: 0, end: 0 },
  dots: { justifyContent: 'center' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  centred: { textAlign: 'center' },
});
