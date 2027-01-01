// S33 Prov (D-184, WP-258): the page of the exams, behind its sign on Home. It
// is one page with two views, and each has one thing to look at:
//
// - the stopwatch from the sign, whose dial says how the latest exam went
//   against the pass mark (SWR-APP-241), with the button to the next one
//   (SWR-APP-246), and the time that is left while an exam goes on, which the
//   learner may also end here without a result (SWR-APP-249);
// - Dina prov, with the day of the real test (SWR-APP-244) and every exam that
//   the learner has taken (SWR-APP-242).
//
// Without access, the page has the free exam of the package's free tier and
// the way to the whole one (SWR-APP-096).
import { endExamWithoutResult, type InstalledRelease } from '@teoriproffs/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useFocusEffect, useRouter } from 'expo-router';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useExplainLock } from '../access/LockProvider';
import type { Offer } from '../access/offer';
import { dateOf, dayAndMonth } from '../dates';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { sheetLeaving } from '../design/Sheet';
import { useLanguage } from '../i18n/LanguageProvider';
import { useArrival } from '../part/arrival';
import { BarPill } from '../part/BarPill';
import { Foot } from '../part/Foot';
import { groundOf } from '../part/ground';
import { move, native } from '../part/motion';
import { PageBar } from '../part/PageBar';
import { rooms } from '../part/rooms';
import { useBack } from '../part/useBack';
import { useReading } from '../part/useFresh';
import { useTable } from '../part/useTable';
import { scopeParams } from '../practice/session';
import { useStore } from '../store/StoreProvider';
import { noteChange } from '../sync/changes';

import { clockOf, formatClock } from './clock';
import { examLook as look } from './examLook';
import { LeaveSheet } from './ExamSheets';
import { readExams, type ExamFacts } from './readExams';
import { awayTime, clearsWatch, dialOfProv } from './stage/bareWatch';
import { ExamTable } from './stage/ExamTable';
import { useGoodToKnow } from './stage/useGoodToKnow';
import { useWatch } from './stage/useWatch';
import { ScoreInDial, TimeInDial, Watch, WatchOnSign } from './stage/Watch';
import { drawn, watchLayout } from './stage/watchLayout';
import { WatchWords } from './stage/WatchWords';
import { useTimeLeft } from './timeLeft';
import { useExamStart } from './useExamStart';
import { useRealTest } from './useRealTest';
import { VerdictMark } from './VerdictMark';

/** In ms: what stands round the watch comes in again after an exam, and how long the cards take to be dealt. */
const time = { back: 260, deals: 760 } as const;

export function ExamPage({ release, offer }: { release: InstalledRelease; offer: Offer }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const { facts, again } = useReading(
    useCallback(() => readExams(db, release, offer), [db, release, offer]),
    { under: true },
  );
  const explainLock = useExplainLock();
  const openExam = useExamStart(release);
  const test = useRealTest(facts.today);
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const layout = watchLayout(screen, bars, fit, fontScale);
  const { side, middle } = layout;
  const { offered, ongoing, exams, left } = facts;
  const { format, free } = offered;
  const [latest] = exams;
  const says = useExamSays(facts, release);

  // The watch on the sign of Home flies here, and back again.
  const arrival = useArrival();
  const values = useWatch(arrival);
  const { round, clears } = useRoundWatch();
  const [shown] = useState(() => ({
    says: Animated.multiply(values.says, dialOfProv),
    words: Animated.multiply(values.words, round),
  }));
  useEffect(
    () =>
      arrival?.lands({
        foot: { x: screen.width / 2, y: middle },
        square: { x: 0, y: (0.5 - drawn.middle) * side, side },
        thing: <WatchOnSign side={side} grown={arrival.grown} />,
      }),
    [arrival, side, middle, screen.width],
  );

  /** Dina prov. */
  const table = useTable(time.deals);
  useBack(table.open ? table.close : undefined);

  function back() {
    if (table.open) table.close();
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  function start() {
    openExam({
      onWatch: () => {
        clears('dial and all');
      },
    });
  }

  /** Whether the learner wants to end the exam in progress, which is not corrected then and never counts. */
  const [leaves, setLeaves] = useState(false);
  const close = () => {
    setLeaves(false);
  };
  function leaveExam() {
    close();
    if (ongoing === undefined) return;
    endExamWithoutResult(db, ongoing.id, { now: Date.now(), randomBytes: getRandomBytes });
    noteChange();
    again();
  }

  const unlock = () => {
    explainLock({ what: 'exam', target: { pathname: '/exam' } });
  };
  const top = bars.top + rooms.bar * fit;
  return (
    <View style={[styles.page, { direction }]} testID="exam-page">
      {table.there ? (
        <View style={StyleSheet.absoluteFill} pointerEvents={table.open ? 'box-none' : 'none'}>
          <ExamTable
            facts={facts}
            test={test}
            unlock={
              free
                ? {
                    title: t('exam.page.unlock'),
                    line: t('home.doors.exam', {
                      questions: release.definition.examFormat.questions,
                      minutes: release.definition.examFormat.timeLimitMinutes,
                    }),
                  }
                : undefined
            }
            room={{
              top,
              width: screen.width,
              height: screen.height - top,
              under: bars.bottom + rooms.under * fit,
            }}
            from={{ x: screen.width / 2, y: middle }}
            shown={table.shown}
            onExam={(id) => {
              router.push({ pathname: '/exam/result', params: { id } });
            }}
            onCoach={() => {
              router.push({ pathname: '/coach/conversations', params: { part: 'exam' } });
            }}
            onUnlock={unlock}
          />
        </View>
      ) : null}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: table.front }]}
        pointerEvents={table.open ? 'none' : 'box-none'}
        accessibilityElementsHidden={table.open}
        importantForAccessibility={table.open ? 'no-hide-descendants' : 'auto'}
      >
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.at, { left: screen.width / 2, top: middle }]}
        >
          <Animated.View
            style={[styles.point, arrival === undefined ? null : { opacity: arrival.stands }]}
          >
            <Watch side={side} hand={arrival === undefined ? undefined : values.hand}>
              <Animated.View style={[styles.dial, { opacity: shown.says }]}>
                {says.dial(side)}
              </Animated.View>
            </Watch>
          </Animated.View>
        </View>
        {/* A tap on the watch opens the exam that it shows, with the same watch in the same place. */}
        {latest === undefined || ongoing !== undefined ? null : (
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={() => {
              if (!clears('all but the dial')) return;
              router.push({
                pathname: '/exam/result',
                params: { id: latest.id, from: 'watch' },
              });
            }}
            style={[
              styles.at,
              {
                left: (screen.width - 0.76 * side) / 2,
                top: middle - 0.4 * side,
                width: 0.76 * side,
                height: 0.78 * side,
              },
            ]}
            testID="exam-watch"
          />
        )}
        <WatchWords {...says.words} layout={layout} shown={shown.words} testID="exam-card" />
        <Animated.View style={[styles.foot, { opacity: round }]} pointerEvents="box-none">
          <Foot
            look={look}
            on
            label={t(ongoing === undefined ? 'exam.stage.take' : 'exam.continue')}
            disabled={ongoing === undefined && !facts.ready}
            onPress={start}
            quiet={
              ongoing !== undefined
                ? {
                    label: t('exam.during.leave'),
                    onPress: () => {
                      setLeaves(true);
                    },
                    testID: 'exam-leave',
                  }
                : free
                  ? { label: t('exam.page.unlock'), onPress: unlock, testID: 'exam-unlock-link' }
                  : left.length === 0
                    ? undefined
                    : {
                        label: t('exam.page.practise', { count: left.length }),
                        onPress: () => {
                          router.push({
                            pathname: '/practice/session',
                            params: scopeParams({ kind: 'exam', questions: left }),
                          });
                        },
                        testID: 'exam-practise',
                      }
            }
            testID="exam-page-start"
          />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.top, { opacity: round }]} pointerEvents="box-none">
        <PageBar
          look={look}
          testID="exam"
          title={{ text: t(table.open ? 'exam.page.exams' : 'home.parts.exam'), language }}
          line={
            table.open
              ? t('exam.stage.passes', { passMark: format.passMark, scored: format.scored })
              : t('exam.stage.holds', {
                  questions: format.questions,
                  minutes: format.timeLimitMinutes,
                })
          }
          onPress={back}
          tools={
            table.open ? undefined : (
              <BarPill
                icon={LayoutGrid}
                label={t('exam.page.exams')}
                onPress={table.deal}
                testID="exam-mine"
              />
            )
          }
        />
      </Animated.View>
      {test.sheet}
      <LeaveSheet
        open={leaves && ongoing !== undefined}
        onClose={close}
        onStay={() => {
          close();
          setTimeout(start, sheetLeaving);
        }}
        onLeave={leaveExam}
      />
    </View>
  );
}

/**
 * An exam opens over the page with the same watch in the same place, and so
 * does the result of the latest one: all that stands round it goes out, and
 * comes in again when the learner is back.
 */
function useRoundWatch() {
  const [round] = useState(() => native(1));
  const away = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!away.current) return;
      away.current = false;
      move(round, 1, time.back).start();
      move(dialOfProv, 1, time.back).start();
    }, [round]),
  );
  return {
    /** How much shows of all that stands round the watch. */
    round,
    /** Lets it go out, and what the dial says too when the next page has something else there. False when it has gone already. */
    clears: (what: 'dial and all' | 'all but the dial') => {
      if (away.current) return false;
      away.current = true;
      clearsWatch();
      move(round, 0, awayTime).start();
      if (what === 'dial and all') move(dialOfProv, 0, awayTime).start();
      return true;
    },
  };
}

/** What the watch and the words under it say: the exam in progress, the latest one, or that the first one waits. */
function useExamSays(
  { offered, ongoing, exams, went, ready }: ExamFacts,
  release: InstalledRelease,
): {
  dial: (side: number) => ReactNode;
  words: Omit<Parameters<typeof WatchWords>[0], 'layout' | 'shown' | 'testID'>;
} {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { format, free } = offered;
  const [latest] = exams;
  const known = useGoodToKnow(release.definition.testAreas);
  if (ongoing !== undefined) {
    return {
      dial: (side) => <RunningDial side={side} {...ongoing} />,
      words: {
        name: t('exam.stage.running'),
        line: t('exam.during.answeredOf', {
          answered: Object.keys(ongoing.answers).length,
          total: ongoing.questionIds.length,
        }),
        known: known.rules(),
      },
    };
  }
  if (latest !== undefined) {
    const { correctScored: correct, scored, passMark, passed } = latest;
    const day = dayAndMonth(dateOf(new Date(latest.submittedAt)), language);
    const line = t('exam.stage.latest', { day });
    return {
      dial: (side) => (
        <ScoreInDial
          side={side}
          {...{ correct, scored, passMark }}
          of={t('exam.stage.of', { scored })}
        />
      ),
      words: {
        name: passed ? t('exam.passed') : t('exam.stage.toPass', { count: passMark - correct }),
        mark: passed ? <VerdictMark passed size={26} /> : undefined,
        line: ready ? line : t('exam.tooFewQuestions'),
        spoken: `${t(passed ? 'exam.passed' : 'exam.failed')}. ${t('exam.result.rightOf', { correct, scored })}.`,
        ...(went === undefined ? {} : { known: known.after(went) }),
      },
    };
  }
  return {
    dial: (side) => (
      <TimeInDial
        side={side}
        time={String(format.timeLimitMinutes)}
        under={t('exam.stage.minutes')}
      />
    ),
    words: {
      name: t(free ? 'exam.page.freeExam' : 'exam.page.first'),
      line: t(ready ? (free ? 'exam.stage.short' : 'exam.stage.like') : 'exam.tooFewQuestions'),
      known: known.first(format),
    },
  };
}

/** The time left of an exam that goes on, in the dial. */
function RunningDial({
  side,
  startedAt,
  endsAt,
}: {
  side: number;
  startedAt: number;
  endsAt: number;
}) {
  const { t } = useTranslation();
  const timeLeft = useTimeLeft(endsAt);
  return (
    <TimeInDial
      side={side}
      time={formatClock(clockOf(timeLeft))}
      share={Math.min(1, timeLeft / (endsAt - startedAt))}
      under={t('exam.stage.left')}
    />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, ...groundOf(look) },
  top: { position: 'absolute', top: 0, start: 0, end: 0 },
  at: { position: 'absolute' },
  // Everything of the watch is placed from the middle of its dial.
  point: { position: 'absolute', left: -1, top: -1, width: 2, height: 2 },
  dial: { position: 'absolute', left: 0, top: 0, width: 2, height: 2 },
  foot: { position: 'absolute', bottom: 0, start: 0, end: 0 },
});
