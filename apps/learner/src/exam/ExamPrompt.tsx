// The popup of an exam that the learner left (C51, D-188). The app follows an
// exam in progress wherever the learner is. When the app opens and the exam
// has time left, it asks whether to go on with it now or later (SWR-APP-258).
// When the time runs out while the learner does something else, or has run
// out while the app was closed, it submits the exam and offers the result
// (SWR-APP-259). It says nothing while the exam's own page is open.
import { ongoingExam, submitExam, type Database, type StoredExam } from '@teoriproffs/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Keyboard, View } from 'react-native';

import { Fit, useFit } from '../design/fit';
import { calmMs, useCalm, useWindowTurn } from '../design/windowTurn';
import { useLaunched } from '../launch/LaunchCover';
import { Popup, PopupText } from '../part/Popup';
import { useStore } from '../store/StoreProvider';
import { noteBehindPages, noteChange } from '../sync/changes';

import { examLook } from './examLook';
import { examPageOpen, useExamPageOpen } from './examPages';
import { useTimeLimit } from './timeLeft';
import { ClockNow } from './ClockNow';
import { WatchThing } from './WatchThing';

interface LeftExam {
  exam: StoredExam;
  /** Whether its time ran out, after which the app submitted it. */
  over: boolean;
  /** Whether the popup shows or waits for its turn, until the learner has chosen. */
  open: boolean;
}

/** The exam in progress whose page is not open. */
function leftExam(db: Database): StoredExam | undefined {
  const exam = ongoingExam(db);
  return exam === undefined || examPageOpen(exam.id) ? undefined : exam;
}

/** What the popup asks as the app opens. An exam whose time has run out is submitted first. */
function readLeft(db: Database): LeftExam | undefined {
  const exam = leftExam(db);
  return exam === undefined ? undefined : { exam, over: false, open: Date.now() < exam.endsAt };
}

/** Runs `onEnd` when the time of the exam is over, wherever the learner is. */
function TimeLimit({ until, onEnd }: { until: number; onEnd: () => void }) {
  useTimeLimit(until, onEnd);
  return null;
}

export function ExamPrompt() {
  const { t } = useTranslation();
  const router = useRouter();
  const db = useStore();
  const launched = useLaunched();
  const [left, setLeft] = useState(() => readLeft(db));
  // Another account's study has exams of its own (D-192).
  const [read, setRead] = useState(db);
  if (read !== db) {
    setRead(db);
    setLeft(readLeft(db));
  }
  // The learner went to the exam or to its result another way.
  const pageOpen = useExamPageOpen(left?.exam.id);
  if (pageOpen && left !== undefined) setLeft(undefined);
  const shown = useWindowTurn(launched && left?.open === true, { first: true });
  const over = left?.over === true;
  const takesTap = useCalm(shown, over ? 'over' : 'in progress');

  useEffect(() => {
    let away = false;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') away = true;
      if (state !== 'active' || !away) return;
      away = false;
      const now = readLeft(db);
      // Without an exam in progress, the popup of one that is over stays.
      if (now !== undefined) setLeft(now);
    });
    return () => {
      subscription.remove();
    };
  }, [db]);

  useEffect(() => {
    if (!shown) return undefined;
    // The learner may be writing, and the keyboard would cover the buttons.
    Keyboard.dismiss();
    if (!over) return undefined;
    // The pages behind it show the exam that is over, once nothing moves.
    const timer = setTimeout(noteBehindPages, calmMs);
    return () => {
      clearTimeout(timer);
    };
  }, [shown, over]);

  if (left === undefined) return null;
  const { exam } = left;
  const counts = { answered: Object.keys(exam.answers).length, total: exam.questionIds.length };

  function handIn() {
    const now = Date.now();
    const ended = leftExam(db);
    if (ended === undefined || now < ended.endsAt) {
      setLeft(undefined);
      return;
    }
    setLeft({
      exam: submitExam(db, ended.id, { now, randomBytes: getRandomBytes }),
      over: true,
      open: true,
    });
    noteChange();
  }

  function close() {
    if (takesTap()) setLeft({ exam, over, open: false });
  }

  /** Goes on with the exam, or to its result. The popup goes at once, as the page comes in. */
  function go() {
    if (!takesTap()) return;
    setLeft(undefined);
    router.push(
      over
        ? { pathname: '/exam/result', params: { id: exam.id, fresh: '1' } }
        : { pathname: '/exam/session', params: { id: exam.id } },
    );
  }

  return (
    <Fit>
      {over ? null : <TimeLimit until={exam.endsAt} onEnd={handIn} />}
      <Popup
        open={shown}
        onClose={close}
        look={examLook}
        thing={<WatchThing startedAt={exam.startedAt} endsAt={exam.endsAt} />}
        title={t(over ? 'exam.left.overTitle' : 'exam.left.title')}
        action={{
          label: t(over ? 'exam.left.result' : 'exam.continue'),
          onPress: go,
          testID: 'left-exam-go',
        }}
        quiet={{
          label: t(over ? 'exam.left.close' : 'exam.left.later'),
          onPress: close,
          testID: 'left-exam-later',
        }}
        testID="left-exam"
      >
        {over ? null : <Clock exam={exam} />}
        <PopupText testID="left-exam-text">
          {over
            ? t('exam.left.over', counts)
            : `${t('exam.left.answered', counts)}\n${t('exam.left.runs')}`}
        </PopupText>
      </Popup>
    </Fit>
  );
}

/** The time that is left, in the middle under the title. */
function Clock({ exam }: { exam: StoredExam }) {
  const fit = useFit();
  return (
    <View style={{ alignItems: 'center', marginTop: 4 * fit }}>
      <ClockNow startedAt={exam.startedAt} endsAt={exam.endsAt} size={30} />
    </View>
  );
}
