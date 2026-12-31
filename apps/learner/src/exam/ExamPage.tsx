// S33 Prov (D-184, WP-258): the page of the exams, behind its sign on Home. It
// is one page with two views, and each has one thing to look at:
//
// - the stopwatch from the sign, whose dial says how the latest exam went
//   against the pass mark (SWR-APP-241), with the button to the next one
//   (SWR-APP-246), and the time that is left while an exam goes on;
// - Dina prov, with the day of the real test (SWR-APP-244) and every exam that
//   the learner has taken (SWR-APP-242).
//
// Without access, the page has the free exam of the package's free tier and
// the way to the whole one (SWR-APP-096).
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useExplainLock } from '../access/LockProvider';
import type { Offer } from '../access/offer';
import { dateOf, dayAndMonth } from '../dates';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { useLanguage } from '../i18n/LanguageProvider';
import { useArrival } from '../part/arrival';
import { BarPill } from '../part/BarPill';
import { Foot } from '../part/Foot';
import { groundOf } from '../part/ground';
import { afterDrawing, move, native } from '../part/motion';
import { PageBar } from '../part/PageBar';
import { useRising } from '../part/rising';
import { rooms } from '../part/rooms';
import { useFresh } from '../part/useFresh';
import { scopeParams } from '../practice/session';
import { useStore } from '../store/StoreProvider';

import { clockOf, formatClock } from './clock';
import { examLook as look } from './examLook';
import { readExams, type ExamFacts } from './readExams';
import { awayTime, clearsWatch } from './stage/bareWatch';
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

/** In ms: the watch and the foot go out as the cards are dealt, and come in again, and how long the dealing takes. */
const time = { away: 170, back: 260, deals: 760 } as const;

export function ExamPage({ release, offer }: { release: InstalledRelease; offer: Offer }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const facts = useFresh(useCallback(() => readExams(db, release, offer), [db, release, offer]));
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
  const { round, start } = useRoundWatch(openExam);
  const [shown] = useState(() => ({
    says: Animated.multiply(values.says, round),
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

  /** Whether Dina prov lies on the table, and how much shows of the watch and its foot. */
  const [chooses, setChooses] = useState(false);
  const [front] = useState(() => native(1));
  const table = useRising(chooses ? true : undefined, time.deals);

  function choose() {
    setChooses(true);
    afterDrawing(() => {
      move(front, 0, time.away).start();
    });
  }

  const toWatch = useCallback(() => {
    setChooses(false);
    move(front, 1, time.back).start();
  }, [front]);

  function back() {
    if (chooses) toWatch();
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  // The phone's Back goes the same way as the arrow.
  useFocusEffect(
    useCallback(() => {
      if (!chooses) return undefined;
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        toWatch();
        return true;
      });
      return () => {
        listener.remove();
      };
    }, [chooses, toWatch]),
  );

  function openResult(id: string) {
    router.push({ pathname: '/exam/result', params: { id } });
  }

  const unlock = () => {
    explainLock({ what: 'exam', target: { pathname: '/exam' } });
  };
  const top = bars.top + rooms.bar * fit;
  return (
    <View style={[styles.page, { direction }]} testID="exam-page">
      {table.there === undefined ? null : (
        <View style={StyleSheet.absoluteFill} pointerEvents={chooses ? 'box-none' : 'none'}>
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
            top={top}
            width={screen.width}
            height={screen.height - top}
            under={bars.bottom + rooms.under * fit}
            from={{ x: screen.width / 2, y: middle }}
            shown={table.shown}
            onExam={openResult}
            onCoach={() => {
              router.push({ pathname: '/coach/conversations', params: { part: 'exam' } });
            }}
            onUnlock={unlock}
          />
        </View>
      )}
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: front }]}
        pointerEvents={chooses ? 'none' : 'box-none'}
        accessibilityElementsHidden={chooses}
        importantForAccessibility={chooses ? 'no-hide-descendants' : 'auto'}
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
        {/* A tap on the watch opens what it says. */}
        {latest === undefined || ongoing !== undefined ? null : (
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={() => {
              openResult(latest.id);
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
                ? undefined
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
          title={{ text: t(chooses ? 'exam.page.exams' : 'home.parts.exam'), language }}
          line={
            chooses
              ? t('exam.stage.passes', { passMark: format.passMark, scored: format.scored })
              : t('exam.stage.holds', {
                  questions: format.questions,
                  minutes: format.timeLimitMinutes,
                })
          }
          onPress={back}
          tools={
            chooses ? undefined : (
              <BarPill
                icon={LayoutGrid}
                label={t('exam.page.exams')}
                onPress={choose}
                testID="exam-mine"
              />
            )
          }
        />
      </Animated.View>
      {test.sheet}
    </View>
  );
}

/**
 * An exam opens over the page with the same watch in the same place: all that
 * stands round it goes out, and comes in again when the learner is back.
 */
function useRoundWatch(openExam: ReturnType<typeof useExamStart>) {
  const [round] = useState(() => native(1));
  const away = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!away.current) return;
      away.current = false;
      move(round, 1, time.back).start();
    }, [round]),
  );
  return {
    /** How much shows of all that stands round the watch. */
    round,
    start: () => {
      if (away.current) return;
      openExam({
        onWatch: () => {
          away.current = true;
          clearsWatch();
          move(round, 0, awayTime).start();
        },
      });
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
