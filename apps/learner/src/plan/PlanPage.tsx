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
import { StyleSheet, View } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { useExplainLock } from '../access/LockProvider';
import { momentLock, progressLock } from '../access/locks';
import { useAccess, useOffer } from '../access/useAccess';
import { checkOutcome, type CheckOutcome } from '../book/book';
import { StateSheet } from '../book/StateSheet';
import { shortDayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, meaningColours, pageMargin } from '../design/tokens';
import { useExamStart } from '../exam/useExamStart';
import { standingOf } from '../home/home';
import { planColours, type PartColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { BarPill } from '../part/BarPill';
import { groundOf } from '../part/ground';
import { PageBar } from '../part/PageBar';
import { PassRing } from '../part/PassRing';
import { ringShares } from '../part/ringLayout';
import { RingPage, type RingRow } from '../part/RingPage';
import { useCovered } from '../part/useCovered';
import { useReading } from '../part/useFresh';
import type { WayOn } from '../part/WaysOn';
import { useStore } from '../store/StoreProvider';

import { BookTest } from './BookTest';
import { dayOfNumber, planOfToday, type PlanFacts } from './planFacts';
import { headOf, roadOf, sessionOf } from './planView';
import { ProgressArt, WayArt, WeekArt } from './stage/planArt';
import { beginsAt, useStepsInRow, type StepInRow, type StepToDo } from './stage/stepsInRow';
import { StepDisc } from './stage/StepDisc';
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

function Door({ release, facts, week }: PageProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const access = useAccess();
  const explainLock = useExplainLock();
  const { width, height } = useSafeAreaFrame();
  const leave = useLeave();
  const packageId = release.package;
  const { examFormat } = release.definition;
  const look = planColours(facts.share);
  const session = sessionOf(facts);
  const steps = useStepsInRow(facts, examFormat.questions)(session);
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
  function opensOf(step: StepInRow): (() => void) | undefined {
    if (step.kind === 'end') return undefined;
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
  function buttonOf(step: StepInRow, row: RingRow): { label: string; onPress: () => void } {
    if (step.kind === 'step') {
      const label = step.locked
        ? 'lock.open'
        : facts.examInProgress === undefined
          ? 'home.start'
          : 'exam.continue';
      return {
        label: t(label),
        onPress: () => {
          start(step.step, noteOf(step));
        },
      };
    }
    if (row.isLast) return { label: t('plan.session.finished'), onPress: leave };
    return { label: t(step.kind === 'end' ? 'plan.oneMore' : 'plan.page.next'), onPress: row.next };
  }

  function openMoment(moment: string, pathname: '/book/lesson' | '/book/check') {
    const target = { pathname, params: { moment } };
    if (momentLock(access, free.has(moment)) === 'open') router.push(target);
    else explainLock({ what: 'moment', target });
  }

  const line = useLine(facts);
  const waysOn = useWaysOn({ release, facts, week, look, onOpen: page.opens });
  const testDay = facts.testDay === undefined ? undefined : dayOfNumber(facts.testDay);
  const explainedMoment = moments.find(({ id }) => id === explained?.moment);
  const closes = () => {
    setOpens(undefined);
  };
  return (
    <>
      <RingPage
        // The row begins anew on a screen that has turned, and with another step to come.
        key={`${String(width)} ${String(height)} ${steps.map(({ key }) => key).join(' ')}`}
        look={look}
        title={t('home.parts.plan')}
        line={line}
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
        onBack={leave}
        things={steps}
        begins={beginsAt(steps)}
        draws={(step, { disc }) => <StepDisc step={step} size={disc} />}
        still={({ ring }) => (
          <PassRing
            size={ring}
            thick={ringShares.thick * ring}
            share={session.testDay ? 0 : Math.min(1, session.studied / Math.max(1, session.goal))}
            look={look}
            colour={meaningColours.good.mark}
          />
        )}
        pill={
          // The test day has no goal (SWR-APP-190).
          session.testDay
            ? undefined
            : t('plan.page.ofGoal', { minutes: session.studied, goal: session.goal })
        }
        opensOf={opensOf}
        hintOf={(step) =>
          t(
            step.kind !== 'done'
              ? 'plan.sheet.hintStep'
              : step.done.kind === 'check'
                ? 'plan.sheet.hintCheck'
                : 'plan.sheet.hintExam',
          )
        }
        ways={waysOn}
        buttonOf={buttonOf}
        quiet={
          // A learner who is provklar without a test day may book the test (SWR-APP-196).
          facts.plan.provklar && testDay === undefined
            ? {
                label: t('plan.book.title'),
                onPress: () => {
                  setOpens('book');
                },
                testID: 'plan-may-book',
              }
            : undefined
        }
        covered={page.covered}
        testID="plan"
      />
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
    </>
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
  release,
  facts,
  week,
  look,
  onOpen,
}: PageProps & {
  look: PartColours;
  /** Runs as the page of a way comes over this one. */
  onOpen: () => void;
}): readonly WayOn[] {
  const { t } = useTranslation();
  const router = useRouter();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const locked = progressLock(useAccess()) !== 'open';
  const shown = useShownTime();
  const road = roadOf(facts);
  const standing = standingOf(
    facts.answers,
    () => facts.plan.likely,
    release.definition.examFormat,
    offer === 'free tier',
  );
  const opens = (page: '/plan/way' | '/plan/week' | '/progress') => () => {
    router.push(page);
    onOpen();
  };
  return [
    {
      id: 'way',
      name: t('plan.page.way'),
      line: t('plan.page.wayLine', { understood: road?.understood ?? 0, total: road?.total ?? 0 }),
      art: <WayArt />,
      onPress: opens('/plan/way'),
    },
    {
      id: 'week',
      name: t('plan.page.week'),
      line: shown(week.total),
      art: <WeekArt week={week} look={look} />,
      onPress: opens('/plan/week'),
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
      art: <ProgressArt score={standing.kind === 'score' ? standing : undefined} />,
      locked,
      onPress: locked
        ? () => {
            explainLock({ what: 'progress', target: { pathname: '/progress' } });
          }
        : opens('/progress'),
    },
  ];
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colours.background },
  middle: { alignItems: 'center', justifyContent: 'center' },
  centred: { textAlign: 'center' },
});
