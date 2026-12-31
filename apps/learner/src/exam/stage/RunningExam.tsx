// An exam in progress (S12 and S13, WP-258): one question at a time on its card,
// under the stopwatch that has become the clock in the bar (SWR-APP-016), with
// no sign of whether an answer is right (SWR-APP-015). The learner puts a flag
// on a question to see it again (SWR-APP-247), and the overview, from which
// they go to any question and hand in (SWR-APP-019, SWR-APP-248), comes up in
// the place of the question. The exam ends when the learner hands it in or its
// time runs out (SWR-APP-017), or when they end it without a result
// (SWR-APP-249).
import type { StoredExam } from '@teoriproffs/local-store';
import { useLocalSearchParams, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import Flag from 'lucide-react-native/icons/flag';
import {
  startTransition,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { AppText } from '../../design/AppText';
import { useFit } from '../../design/fit';
import { Icon } from '../../design/Icon';
import { RoundTool } from '../../design/RoundTool';
import { ShortNote, useShortNote } from '../../design/ShortNote';
import { colours, pageMargin } from '../../design/tokens';
import type { Language } from '../../i18n/languages';
import { useLanguage } from '../../i18n/LanguageProvider';
import { Foot } from '../../part/Foot';
import { afterDrawing, move, native, soft, type Shown } from '../../part/motion';
import { Parts } from '../../part/Parts';
import { examQuestionsInTurn } from '../../practice/optionOrder';
import { LanguageButton, useQuestionLanguage } from '../../practice/QuestionLanguageSwitch';
import { passTime } from '../../practice/stage/passing';
import { QuestionStage, type Asked } from '../../practice/stage/QuestionStage';
import { examSuit } from '../../practice/stage/suits';
import { ReadAloudButton } from '../../readAloud/ReadAloudButton';
import { readAloudTexts } from '../../readAloud/texts';
import { useStore } from '../../store/StoreProvider';
import { useStudyActivity } from '../../studyTime/StudyClockProvider';
import { examLook as look } from '../examLook';
import { useExamPage } from '../examPages';
import { LeaveSheet, SubmitSheet } from '../ExamSheets';
import { OverviewButton } from '../OverviewButton';
import { useExamSession } from '../useExamSession';

import { Overview } from './Overview';
import { SessionBar } from './SessionBar';

/** In ms: a question goes out as the overview comes up in its place, and comes in again. */
const time = { away: 170, back: 260, up: 420 } as const;
/** In ms: the questions beside the one that shows are made ready once it has come to rest. */
const readyAfter = passTime + 90;

interface RunningExamProps {
  initial: StoredExam;
  /** Whether the first question still waits for the stopwatch to go up. */
  waits: boolean;
  /** How much shows of the bar and of the foot. */
  shown: Shown;
  /** The room of the stopwatch in the bar, in dp. */
  room: number;
  /** The learner hands the exam in. All but the stopwatch goes out at once. */
  onHandsIn: () => void;
  /** The exam is handed in, by the learner or as its time ran out. */
  onSubmitted: (examId: string) => void;
  /** The learner has ended it without a result. */
  onEnded: () => void;
}

/** The first question without an answer, where an exam goes on after a break. */
function firstOpen(exam: StoredExam): number {
  return Math.max(
    0,
    exam.questionIds.findIndex((questionId) => exam.answers[questionId] === undefined),
  );
}

export function RunningExam({
  initial,
  waits,
  shown,
  room,
  onHandsIn,
  onSubmitted,
  onEnded,
}: RunningExamProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const still = useReducedMotion();
  const { width } = useSafeAreaFrame();
  const db = useStore();
  const router = useRouter();
  const session = useExamSession(initial);
  const { exam, ended } = session;
  useExamPage(exam.id);
  const [questions] = useState(() => examQuestionsInTurn(db, initial));
  const [index, setIndex] = useState(() => firstOpen(initial));
  /** The places of the questions that lie on the stage, and the language of the one that goes. */
  const [lying, setLying] = useState<readonly number[]>([index]);
  const [left, setLeft] = useState<{ place: number; language: Language }>();
  const [overview, setOverview] = useState(false);
  const [sheet, setSheet] = useState<'leave' | 'submit'>();
  const [scrolled, setScrolled] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const [notice, setNotice] = useState<string>();
  // What the learner just did with the flag, which a note under the bar says for a moment.
  const [note, showNote] = useShortNote();
  const submitted = exam.submittedAt !== undefined;
  const done = submitted || ended;

  // The phone's Back goes between a question and the overview, where the
  // learner hands in, so that an exam is never left by mistake.
  const allowLeaving = usePreventRemove(!done, () => {
    setSheet(undefined);
    setOverview((over) => !over);
  });
  useOver({ submitted, ended }, () => {
    allowLeaving();
    if (submitted) onSubmitted(exam.id);
    else onEnded();
  });

  const total = exam.questionIds.length;
  const questionId = exam.questionIds[index] ?? '';
  const question = questions.get(questionId);
  const now = useQuestionLanguage(question);
  const answered = exam.questionIds.filter((id) => exam.answers[id] !== undefined).length;
  const endStudy = useStudyActivity({
    package: exam.package,
    activity: 'exam',
    id: exam.id,
    questions: answered,
  });
  const { front, up, ready } = useOverview(overview, still);
  // The overview follows the answers when nothing else is going on.
  const examInOverview = useDeferredValue(exam);
  const indexInOverview = useDeferredValue(index);
  const toAnswer = exam.questionIds.flatMap((id, place) =>
    exam.answers[id] === undefined && questions.has(id) ? [place] : [],
  );
  const [next] = toAnswer;

  useEffect(() => {
    if (waits) return undefined;
    const timer = setTimeout(() => {
      // A tap goes before it.
      startTransition(() => {
        setLying([index - 1, index, index + 1]);
      });
    }, readyAfter);
    return () => {
      clearTimeout(timer);
    };
  }, [index, waits]);

  function go(to: number) {
    setLeft({ place: index, language: now.language });
    setLying([index, to]);
    setIndex(to);
    setOverview(false);
    setNotice(undefined);
    showNote(undefined);
    setScrolled(false);
    AccessibilityInfo.announceForAccessibility(t('exam.questionOf', { number: to + 1, total }));
  }

  function toOverview() {
    showNote(undefined);
    setScrolled(false);
    setOverview(true);
  }

  const last = index === total - 1;
  const chosen = exam.answers[questionId] !== undefined;
  const submit = {
    label: t('exam.submit'),
    onPress: () => {
      setSheet('submit');
    },
    testID: 'submit-exam',
  };
  const back = {
    label: t('exam.previous'),
    onPress: () => {
      go(index - 1);
    },
    waits: index === 0,
    testID: 'previous',
  };
  const pages = [...new Set([index, ...lying])].flatMap((place): Asked[] => {
    const id = exam.questionIds[place];
    const one = id === undefined ? undefined : questions.get(id);
    if (id === undefined || one === undefined) return [];
    return [
      {
        number: place + 1,
        question: one,
        language: place === index ? now.language : place === left?.place ? left.language : language,
        selected: exam.answers[id],
        answered: undefined,
      },
    ];
  });
  return (
    <>
      <Animated.View
        onLayout={(event) => {
          setBarHeight(event.nativeEvent.layout.height);
        }}
        style={{ opacity: shown }}
      >
        <SessionBar
          kind={overview ? 'back' : 'close'}
          label={overview ? undefined : t('exam.during.close')}
          onPress={() => {
            if (overview) setOverview(false);
            else setSheet('leave');
          }}
          startedAt={exam.startedAt}
          endsAt={exam.endsAt}
          room={room}
          line={
            overview
              ? t('exam.during.answeredOf', { answered, total })
              : t('exam.questionOf', { number: index + 1, total })
          }
          lineTestID={overview ? 'answered-count' : 'question-number'}
          tools={
            <Animated.View
              pointerEvents={overview ? 'none' : 'auto'}
              accessibilityElementsHidden={overview}
              importantForAccessibility={overview ? 'no-hide-descendants' : 'auto'}
              style={[styles.tools, { gap: 8 * fit, opacity: front }]}
            >
              <OverviewButton onPress={toOverview} />
              {question === undefined ? null : (
                <>
                  <LanguageButton question={now} onMissing={setNotice} />
                  <ReadAloudButton
                    key={`${question.id}-${now.language}`}
                    {...readAloudTexts(question, now.language)}
                    onNotice={setNotice}
                  />
                </>
              )}
            </Animated.View>
          }
        />
        <Parts number={index + 1} size={total} look={look} line={scrolled} testID="exam-parts" />
      </Animated.View>
      <View style={styles.fill}>
        <Animated.View
          pointerEvents={overview || done ? 'none' : 'auto'}
          accessibilityElementsHidden={overview}
          importantForAccessibility={overview ? 'no-hide-descendants' : 'auto'}
          style={[StyleSheet.absoluteFill, { opacity: front }]}
        >
          {question === undefined ? (
            <AppText style={{ margin: pageMargin * fit }}>{t('exam.missing')}</AppText>
          ) : (
            <QuestionStage
              suit={examSuit}
              pages={pages}
              number={index + 1}
              waits={waits}
              corner={({ id }) => (
                <FlagTool
                  marked={exam.marked.includes(id)}
                  onPress={() => {
                    const marked = !exam.marked.includes(id);
                    session.mark(id, marked);
                    const text = t(marked ? 'exam.during.marked' : 'exam.during.unmarked');
                    AccessibilityInfo.announceForAccessibility(text);
                    showNote({ text, icon: Flag });
                  }}
                />
              )}
              notice={notice}
              width={width}
              onSelect={(optionId) => {
                session.answer(questionId, optionId);
              }}
              onOpenImage={() => {
                router.push({
                  pathname: '/image',
                  params: { package: question.package, question: question.id },
                });
              }}
              onScrolled={setScrolled}
            />
          )}
        </Animated.View>
        {ready ? (
          <Animated.View
            pointerEvents={overview ? 'auto' : 'none'}
            accessibilityElementsHidden={!overview}
            importantForAccessibility={overview ? 'auto' : 'no-hide-descendants'}
            style={[StyleSheet.absoluteFill, up]}
            testID="exam-overview"
          >
            <Overview
              exam={examInOverview}
              current={indexInOverview}
              onOpen={go}
              onScrolled={setScrolled}
            />
          </Animated.View>
        ) : null}
      </View>
      <Animated.View style={{ opacity: shown }}>
        {!overview ? (
          <Foot
            look={look}
            // Without an answer the way on waits in white, so that no question is left by mistake.
            white={!chosen}
            on={chosen && !last}
            label={t(
              last ? 'exam.during.toOverview' : chosen ? 'exam.stage.next' : 'exam.during.skip',
            )}
            onPress={() => {
              if (last) toOverview();
              else go(index + 1);
            }}
            quiet={back}
            testID="next"
          />
        ) : next === undefined ? (
          <Foot look={look} {...submit} quiet={{ ...back, waits: true }} />
        ) : (
          <Foot
            look={look}
            on
            label={t('exam.during.answerLeft', { count: toAnswer.length })}
            onPress={() => {
              go(next);
            }}
            quiet={submit}
            testID="answer-left"
          />
        )}
      </Animated.View>
      <ShortNote note={note} top={barHeight} ground={look.ink} testID="mark-note" />
      {/* The sheets go down as the exam ends. */}
      <LeaveSheet
        open={sheet === 'leave' && !done}
        onClose={() => {
          setSheet(undefined);
        }}
        onLeave={() => {
          setSheet(undefined);
          afterDrawing(() => {
            // The time so far is kept first, and then counts as practice with the answers.
            endStudy();
            session.end();
          });
        }}
      />
      <SubmitSheet
        open={sheet === 'submit' && !done}
        onClose={() => {
          setSheet(undefined);
        }}
        onSubmit={() => {
          // The sheet goes down first, so that nothing halts under the finger.
          setSheet(undefined);
          onHandsIn();
          afterDrawing(session.submit);
        }}
        left={total - answered}
        endsAt={exam.endsAt}
      />
    </>
  );
}

/**
 * Calls `then` once the exam is over. The picture of a question may lie over
 * the exam as its time runs out. It goes first, so that the result shows at
 * once, and Klar on it does not lead back to an exam that is over.
 */
function useOver({ submitted, ended }: { submitted: boolean; ended: boolean }, then: () => void) {
  const navigation = useNavigation();
  const router = useRouter();
  const params = useLocalSearchParams();
  const over = useEffectEvent(() => {
    if (!navigation.isFocused()) router.dismissTo({ pathname: '/exam/session', params });
    then();
  });
  const called = useRef(false);
  useEffect(() => {
    if ((!submitted && !ended) || called.current) return;
    called.current = true;
    over();
  }, [submitted, ended]);
}

/** The overview comes up in the place of the question. It is made out of sight once the learner has read for a moment, so that it comes at once. */
function useOverview(open: boolean, still: boolean) {
  const [values] = useState(() => {
    const comes = native(0);
    const goes = (first: number, last: number) =>
      comes.interpolate({ inputRange: [0, 1], outputRange: [first, last] });
    return {
      front: native(1),
      comes,
      up: {
        opacity: comes.interpolate({
          inputRange: [0, 0.4],
          outputRange: [0, 1],
          extrapolate: 'clamp',
        }),
        transform: [{ translateY: goes(26, 0) }, { scale: goes(0.97, 1) }],
      },
    };
  });
  const { front, comes } = values;
  const [ready, setReady] = useState(false);
  if (open && !ready) setReady(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      startTransition(() => {
        setReady(true);
      });
    }, 1600);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  const was = useRef(false);
  useEffect(() => {
    if (was.current === open) return undefined;
    was.current = open;
    return afterDrawing(() => {
      move(front, open ? 0 : 1, still ? 0 : open ? time.away : time.back).start();
      move(comes, open ? 1 : 0, still ? 0 : open ? time.up : time.away, soft).start();
    });
  }, [open, still, front, comes]);
  return { front, up: values.up, ready };
}

/** The flag at the corner of a question, to see it again before the exam is handed in. */
function FlagTool({ marked, onPress }: { marked: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <RoundTool
      role="togglebutton"
      label={t('exam.during.mark')}
      checked={marked}
      fill={marked ? look.ink : undefined}
      overPicture
      onPress={onPress}
      testID="mark-question"
    >
      <Icon icon={Flag} colour={marked ? colours.surface : colours.text} size={20} />
    </RoundTool>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tools: { flexDirection: 'row', alignItems: 'center' },
});
