// S11, S12 and S13 An exam (D-184, WP-258), on one page: first its start, with
// the stopwatch in the middle, and then its questions, with the same stopwatch
// as the clock in the bar. An exam in progress opens at its questions.
import { examShortfalls } from '@teoriproffs/core';
import { storedExam, type InstalledRelease, type StoredExam } from '@teoriproffs/local-store';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccessGate } from '../access/AccessGate';
import { useOffer, useWithoutAccount } from '../access/useAccess';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { examLook as look } from '../exam/examLook';
import { examOfferOf, examQuestionsOf, timeLimitsOf } from '../exam/examOffer';
import { readExamTime, writeExamTime } from '../exam/examTime';
import { newExam } from '../exam/newExam';
import { RunningExam } from '../exam/stage/RunningExam';
import { StartOfExam } from '../exam/stage/StartOfExam';
import { TimeSheet } from '../exam/stage/TimeSheet';
import { useExamWay } from '../exam/stage/useExamWay';
import { useGoodToKnow } from '../exam/stage/useGoodToKnow';
import { ClockDisc, DiscOnWay, TimeInDial, WatchOnWay } from '../exam/stage/Watch';
import { clockPlace, watchLayout } from '../exam/stage/watchLayout';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { groundOf } from '../part/ground';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

/** What the address of the page says. */
interface Address {
  /** The exam in progress, or undefined for a new one. */
  id?: string;
  /** Whether Prov opened it, whose stopwatch stands in the same place. */
  from?: string;
  why?: string;
  note?: string;
}

export function ExamSessionScreen() {
  const { t } = useTranslation();
  const db = useStore();
  const params = useLocalSearchParams();
  const [address] = useState((): Address => params);
  const [ongoing] = useState(() =>
    address.id === undefined ? undefined : storedExam(db, address.id),
  );
  if (address.id === undefined) {
    return (
      <AccessGate what="exam" freeTier target={{ pathname: '/exam' }}>
        <NewExam address={address} />
      </AccessGate>
    );
  }
  if (ongoing === undefined) return <MessageScreen message={t('exam.notFound')} />;
  if (ongoing.submittedAt !== undefined) {
    return <Redirect href={{ pathname: '/exam/result', params: { id: ongoing.id } }} />;
  }
  return (
    <Fit>
      <ExamOnWatch address={address} ongoing={ongoing} />
    </Fit>
  );
}

function NewExam({ address }: { address: Address }) {
  const { t } = useTranslation();
  const release = useStudyPackage();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <Fit>
      <ExamOnWatch address={address} release={release} />
    </Fit>
  );
}

function ExamOnWatch({
  address: { from, why, note },
  ongoing,
  release,
}: {
  address: Address;
  ongoing?: StoredExam;
  /** The package of a new exam. */
  release?: InstalledRelease;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const screen = useSafeAreaFrame();
  const bars = useSafeAreaInsets();
  const layout = watchLayout(screen, bars, fit, fontScale);
  const clock = clockPlace(bars.top, screen.width, fit, direction === 'rtl');
  const [exam, setExam] = useState(ongoing);
  const way = useExamWay({ fromWatch: from === 'watch', runs: exam !== undefined });
  const start = useStart(release);
  const { rules } = useGoodToKnow([]);

  function leave() {
    way.leave(() => {
      if (router.canGoBack()) router.back();
      else router.replace('/exam');
    });
  }

  return (
    <View style={[styles.page, { direction }]} testID="exam-session">
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.ground, { opacity: way.here }]}
      />
      {start === undefined || !way.waits ? null : (
        <View
          pointerEvents={exam === undefined ? 'box-none' : 'none'}
          style={StyleSheet.absoluteFill}
        >
          <StartOfExam
            exam={start.exam}
            ready={start.ready}
            layout={layout}
            minutes={start.minutes}
            why={why}
            note={note}
            rules={rules()}
            shown={way.start}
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
      {exam === undefined ? null : (
        <View style={styles.page} pointerEvents={way.waits ? 'none' : 'auto'}>
          <RunningExam
            initial={exam}
            waits={way.waits}
            shown={way.bar}
            room={clock.room}
            onSubmitted={(id) => {
              router.replace({ pathname: '/exam/result', params: { id, fresh: '1' } });
            }}
            onEnded={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/exam');
            }}
          />
        </View>
      )}
      <WatchOnWay
        side={layout.side}
        from={{ x: screen.width / 2, y: layout.middle }}
        clock={clock}
        fly={way.fly}
        shown={way.here}
      >
        {exam === undefined ? null : (
          <DiscOnWay
            side={layout.side}
            fly={way.fly}
            startedAt={exam.startedAt}
            endsAt={exam.endsAt}
          />
        )}
        {start === undefined || !way.waits ? null : (
          <Animated.View style={[styles.point, { opacity: way.start }]}>
            <TimeInDial
              side={layout.side}
              time={String(start.minutes)}
              under={t('exam.stage.minutes')}
            />
          </Animated.View>
        )}
      </WatchOnWay>
      {exam === undefined ? null : (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: way.bar }]}>
          <ClockDisc clock={clock} startedAt={exam.startedAt} endsAt={exam.endsAt} />
        </Animated.View>
      )}
      {start?.sheet}
    </View>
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
