// An exam on its stopwatch (S11 to S14, WP-258), all on one page, so that the
// same watch goes through all of it: it stands in the middle before the exam,
// is the clock in the bar while the learner answers, and comes back to the
// middle, where its hand sweeps up to the score. The page can also open at the
// questions of an exam in progress, or at the result of one that is over.
import { examShortfalls } from '@teoriproffs/core';
import type { InstalledRelease, StoredExam } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccess, useOffer, useWithoutAccount } from '../../access/useAccess';
import { useFit } from '../../design/fit';
import { useLanguage } from '../../i18n/LanguageProvider';
import { learnerAnswers } from '../../newLearner/answers';
import { groundOf } from '../../part/ground';
import { useBack } from '../../part/useBack';
import { useFresh } from '../../part/useFresh';
import { useTable } from '../../part/useTable';
import { useStore } from '../../store/StoreProvider';
import { examLook as look } from '../examLook';
import { examOfferOf, examQuestionsOf, timeLimitsOf } from '../examOffer';
import { readExamTime, writeExamTime } from '../examTime';
import { newExam } from '../newExam';
import { readResult } from '../readResult';

import { dialOfProv } from './bareWatch';
import { ResultOfExam } from './ResultOfExam';
import { RunningExam } from './RunningExam';
import { StartOfExam } from './StartOfExam';
import { SweepInDial } from './Sweep';
import { TimeSheet } from './TimeSheet';
import { useExamWay } from './useExamWay';
import { useGoodToKnow } from './useGoodToKnow';
import { useVerdict } from './useVerdict';
import { ClockDisc, DiscOnWay, ScoreInDial, TimeInDial, WatchOnWay } from './Watch';
import { clockPlace, watchLayout } from './watchLayout';

/** In ms: how long the areas of a result take to be dealt. */
const deals = 760;

interface ExamOnWatchProps {
  /** Whether Prov opened it, whose stopwatch stands in the same place. */
  fromWatch: boolean;
  /** The package of a new exam, why the plan has it now, and which step stands before it (D-170). */
  begins?: { release: InstalledRelease; why: string | undefined; note: string | undefined };
  /** The exam in progress, with which the learner goes on. */
  ongoing?: StoredExam;
  /** The exam whose result shows, and whether it has just been handed in. */
  handedIn?: { id: string; fresh: boolean };
}

export function ExamOnWatch({ fromWatch, begins, ongoing, handedIn }: ExamOnWatchProps) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const layout = watchLayout(screen, bars, fit, fontScale);
  const { side, middle } = layout;
  const clock = clockPlace(bars.top, screen.width, fit, direction === 'rtl');
  const [exam, setExam] = useState(ongoing);
  const [over, setOver] = useState(handedIn);
  const phase = over !== undefined ? 'result' : exam !== undefined ? 'questions' : 'start';
  const start = useStart(begins?.release);
  const { rules } = useGoodToKnow([]);
  const result = useResult(over?.id);
  const way = useExamWay({ fromWatch, phase, made: result !== undefined });
  const table = useTable(deals);
  const { correctScored: correct = 0, scored = 1, passMark = 0 } = result?.exam ?? {};
  const passed = result?.exam.passed === true;
  const verdict = useVerdict({
    fresh: handedIn?.fresh !== false,
    ready: way.landed && result !== undefined,
    share: correct / scored,
    passed,
    spoken: `${t(passed ? 'exam.passed' : 'exam.failed')}. ${t('exam.result.rightOf', { correct, scored })}.`,
  });
  const [shown] = useState(() => {
    const said = (value: Animated.Value) => Animated.multiply(way.round, value);
    return {
      watch: Animated.multiply(way.here, table.front),
      hand: Animated.multiply(way.lands, verdict.hand),
      words: Animated.multiply(said(verdict.words), table.front),
      foot: Animated.multiply(said(verdict.way), table.front),
      bar: said(verdict.way),
    };
  });

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/exam');
  }

  function leave() {
    // Prov has the same score in the same dial, so that stands there as this page goes.
    if (over !== undefined && fromWatch) dialOfProv.setValue(1);
    way.leave(close);
  }

  useBack(table.open ? table.close : phase === 'questions' ? undefined : leave);

  /** The questions lie there out of sight until the result has come to rest. */
  const running = over !== undefined && verdict.settled ? undefined : exam;
  return (
    <View
      style={[styles.page, { direction }]}
      testID={over === undefined ? 'exam-session' : 'exam-result'}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.ground, { opacity: way.here }]}
      />
      {start === undefined || !way.waits ? null : (
        <View
          pointerEvents={phase === 'start' ? 'box-none' : 'none'}
          style={StyleSheet.absoluteFill}
        >
          <StartOfExam
            exam={start.exam}
            ready={start.ready}
            layout={layout}
            minutes={start.minutes}
            why={begins?.why}
            note={begins?.note}
            rules={rules()}
            shown={way.round}
            onTime={start.onTime}
            onStart={() => {
              way.begin(() => {
                setExam((begun) => begun ?? start.begin());
              });
            }}
            onBack={leave}
          />
        </View>
      )}
      {running === undefined ? null : (
        <Animated.View
          style={[styles.page, { opacity: way.asks }]}
          pointerEvents={way.waits || over !== undefined ? 'none' : 'auto'}
        >
          <RunningExam
            initial={running}
            waits={way.waits}
            shown={way.bar}
            room={clock.room}
            onHandsIn={way.clears}
            onSubmitted={(id) => {
              setOver({ id, fresh: true });
            }}
            onEnded={() => {
              way.end(close);
            }}
          />
        </Animated.View>
      )}
      <WatchOnWay
        side={side}
        from={{ x: screen.width / 2, y: middle }}
        clock={clock}
        fly={way.fly}
        shown={shown.watch}
      >
        {running === undefined ? null : (
          <DiscOnWay
            side={side}
            fly={way.fly}
            startedAt={running.startedAt}
            endsAt={running.endsAt}
          />
        )}
        {start === undefined || !way.waits ? null : (
          <Animated.View style={[styles.point, { opacity: way.round }]}>
            <TimeInDial side={side} time={String(start.minutes)} under={t('exam.stage.minutes')} />
          </Animated.View>
        )}
        {result === undefined ? null : (
          <>
            {verdict.sweeps ? (
              <Animated.View style={[styles.point, { opacity: shown.hand }]}>
                <SweepInDial
                  side={side}
                  share={correct / scored}
                  pass={passMark / scored}
                  run={verdict.run}
                />
              </Animated.View>
            ) : null}
            <Animated.View style={[styles.point, { opacity: verdict.says }]}>
              <ScoreInDial
                side={side}
                {...{ correct, scored, passMark }}
                of={t('exam.stage.of', { scored })}
              />
            </Animated.View>
          </>
        )}
      </WatchOnWay>
      {running === undefined ? null : (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: way.bar }]}>
          <ClockDisc clock={clock} startedAt={running.startedAt} endsAt={running.endsAt} />
        </Animated.View>
      )}
      {result === undefined ? null : (
        <ResultOfExam
          result={result}
          fresh={over?.fresh === true}
          layout={layout}
          table={table}
          shown={shown}
          onDone={leave}
        />
      )}
      {start?.sheet}
    </View>
  );
}

/** The result of an exam that is over, read again as the learner comes back to it from practice or from a lesson. */
function useResult(examId: string | undefined) {
  const db = useStore();
  const offer = useOffer();
  const access = useAccess();
  return useFresh(
    useCallback(
      () => (examId === undefined ? undefined : readResult(db, examId, offer, access)),
      [db, examId, offer, access],
    ),
  );
}

/** What a new exam needs before it starts: which exam it is, whether the package has enough questions, and its time (SWR-APP-022). */
function useStart(release: InstalledRelease | undefined) {
  const db = useStore();
  const offer = useOffer();
  const withoutAccount = useWithoutAccount();
  const exam = release === undefined ? undefined : examOfferOf(release, offer);
  const limits = exam === undefined ? [] : timeLimitsOf(exam);
  // The place of the chosen time among the times of the exam, which the app keeps for the next one.
  const [time, setTime] = useState(() => readExamTime(learnerAnswers.get().account, limits.length));
  const [choosing, setChoosing] = useState(false);
  const [ready] = useState(
    () =>
      release !== undefined &&
      exam !== undefined &&
      examShortfalls(examQuestionsOf(db, release, exam), exam.format).length === 0,
  );
  if (release === undefined || exam === undefined) return undefined;
  const minutes = limits[time] ?? exam.format.timeLimitMinutes;
  return {
    exam,
    ready,
    minutes,
    begin: () => newExam(db, release, exam, { minutes, withoutAccount }),
    onTime:
      limits.length < 2
        ? undefined
        : () => {
            setChoosing(true);
          },
    sheet: (
      <TimeSheet
        open={choosing}
        limits={limits}
        time={time}
        onTime={(place) => {
          setTime(place);
          writeExamTime(learnerAnswers.get().account, place);
          setChoosing(false);
        }}
        onClose={() => {
          setChoosing(false);
        }}
      />
    ),
  };
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  ground: groundOf(look),
  // Everything of the watch is placed from the middle of its dial.
  point: { position: 'absolute', left: 0, top: 0, width: 2, height: 2 },
});
