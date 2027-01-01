// S07 and S08 A practice session (D-175, WP-258): one question at a time, on a
// card from the deck of Övning with its answers under it. The learner selects
// an option and answers with the green button, so a slip of the finger is not
// an answer. Then the feedback rises from the foot, with the explanation, the
// sources, the coach and the report of an error, and the next card comes up as
// this one goes off. The learner ends the session whenever they like, which
// shows what it gave (S44). Without access to the package, it practises the
// free tier's questions, also when a link opens it (SWR-APP-096).
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Bookmark from 'lucide-react-native/icons/bookmark';
import BookmarkCheck from 'lucide-react-native/icons/bookmark-check';
import type { TFunction } from 'i18next';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import Reanimated, { FadeOut, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { AccessGate } from '../access/AccessGate';
import { Fit } from '../design/fit';
import { answerHaptic } from '../design/haptics';
import { MessageScreen } from '../design/MessageScreen';
import { ShortNote, useShortNote } from '../design/ShortNote';
import { pageStaysUnder } from '../part/pageStaysUnder';
import { areaNameIn, type ShownText } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import { Foot } from '../part/Foot';
import { groundOf } from '../part/ground';
import { PageBar } from '../part/PageBar';
import { Parts } from '../part/Parts';
import { useWaits } from '../part/useWaits';
import { AnswerPanel } from '../practice/AnswerPanel';
import { EndOfSession } from '../practice/EndOfSession';
import { explanationOf } from '../practice/explanation';
import { LanguageButton, useQuestionLanguage } from '../practice/QuestionLanguageSwitch';
import {
  hasEnd,
  scopeAfter,
  scopeFromParams,
  studyActivityOf,
  type PracticeScope,
} from '../practice/session';
import { CardTurns, useTurnOver } from '../practice/stage/CardTurns';
import { QuestionStage, type Asked } from '../practice/stage/QuestionStage';
import { practiceSuit } from '../practice/stage/suits';
import { SaveToggle } from '../practice/SaveToggle';
import { areaThing } from '../practice/things';
import { usePracticeSession } from '../practice/usePracticeSession';
import { useStartPractice } from '../practice/useStartPractice';
import { useStudyPackage } from '../practice/useStudyPackage';
import { ReadAloudButton } from '../readAloud/ReadAloudButton';
import { readAloudTexts } from '../readAloud/texts';
import { useStudyActivity } from '../studyTime/StudyClockProvider';

const { look } = practiceSuit;

/** In ms: the next question is put under this one once the feedback stands. */
const readyAfter = 520;
/** The feedback goes softly as the next card comes. */
const goes = FadeOut.duration(180).reduceMotion(ReduceMotion.System);

export function PracticeSessionScreen() {
  return (
    <AccessGate what="practice" freeTier>
      <Fit>
        <PracticeSessionOfPackage />
      </Fit>
    </AccessGate>
  );
}

/** Leaves the session for the page it came from, or for Övning when a link opened it. */
function useLeave() {
  const router = useRouter();
  return () => {
    if (router.canGoBack()) router.back();
    else router.replace('/practice');
  };
}

function PracticeSessionOfPackage() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const params = useLocalSearchParams();
  const scope = scopeFromParams(params);
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return <Session release={release} scope={scope} fromCard={params.from === 'card'} />;
}

function Session({
  release,
  scope,
  fromCard,
}: {
  release: InstalledRelease;
  scope: PracticeScope;
  /** Whether a card of Övning opened it, which turns into the first question. */
  fromCard: boolean;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { direction, language } = useLanguage();
  const { width } = useSafeAreaFrame();
  const leave = useLeave();
  const session = usePracticeSession(release.package, scope);
  const goOn = useStartPractice(release.package, { replace: true });
  const [ended, setEnded] = useState(false);
  const { question, answer } = session;
  // The end shows once the learner closes a session with answers, or when a
  // session of mistakes or a step of Din plan has no question left.
  const showsEnd = session.answered > 0 && (ended || question === undefined);
  // The session's study time is kept as the end shows, so that the end can
  // say its minutes.
  useStudyActivity(
    showsEnd
      ? undefined
      : {
          package: release.package,
          activity: studyActivityOf(scope),
          id: session.sessionId,
          questions: session.answered,
        },
  );
  const [scrolled, setScrolled] = useState(false);
  const [footerHeight, setFooterHeight] = useState(0);
  const [feedbackHeight, setFeedbackHeight] = useState(0);
  const [notice, setNotice] = useState<string>();
  // What the learner just did with Spara, which a note under the bar says
  // for a moment (the PO, 2026-12-22).
  const [note, showNote] = useShortNote();
  const [barHeight, setBarHeight] = useState(0);
  const turnOver = useTurnOver(fromCard);
  const waits = useWaits(!fromCard);
  const shown = useQuestionLanguage(question);
  /** The question before, while its card goes off, and whether the next one lies under the one that shows. */
  const [before, setBefore] = useState<Asked>();
  const [ready, setReady] = useState(false);
  const answered = answer !== undefined;
  useEffect(() => {
    if (!answered) return undefined;
    // The feedback has the phone to itself as it rises.
    const timer = setTimeout(() => {
      setReady(true);
    }, readyAfter);
    return () => {
      clearTimeout(timer);
    };
  }, [answered]);

  if (showsEnd) {
    return (
      <EndOfSession
        release={release}
        scope={scope}
        sessionId={session.sessionId}
        questions={session.questions}
        onDone={leave}
        onGoOn={() => {
          goOn(scopeAfter(scope, session.left()));
        }}
        onUsedUp={() => {
          goOn({ kind: 'all' }, { byItself: true });
        }}
        onMistakes={() => {
          router.replace({ pathname: '/practice/session', params: { scope: 'mistakes' } });
        }}
        onPlan={() => {
          router.dismissTo('/plan');
        }}
      />
    );
  }
  if (question === undefined) return <MessageScreen message={t('practice.noQuestions')} />;

  const asked: Asked = {
    number: session.number,
    question,
    language: shown.language,
    selected: session.selected,
    answered: answer?.answer,
  };
  const { coming } = session;
  const following: Asked | undefined =
    coming === undefined || !ready
      ? undefined
      : {
          number: session.number + 1,
          question: coming,
          language,
          selected: undefined,
          answered: undefined,
        };

  function close() {
    if (session.answered > 0) setEnded(true);
    else leave();
  }

  function submit() {
    const event = session.submit();
    if (event === undefined) return;
    answerHaptic(event.correct);
    AccessibilityInfo.announceForAccessibility(
      event.correct ? t('book.right') : t('book.notQuite'),
    );
  }

  function next() {
    setBefore(asked);
    setReady(false);
    session.next();
    setNotice(undefined);
    showNote(undefined);
    setScrolled(false);
  }

  const areaName = (id: string, shownIn: Language) =>
    areaNameIn(release.definition.testAreas, id, shownIn);
  const fixed = hasEnd(scope);
  return (
    <View
      pointerEvents={turnOver === undefined ? 'auto' : 'none'}
      // Until the question has come to rest, the ground of the deck's page is its ground too.
      style={[
        styles.screen,
        (turnOver === undefined || !pageStaysUnder) && styles.ground,
        { direction },
      ]}
      testID="practice-session"
    >
      {turnOver === undefined ? null : <CardTurns {...turnOver} />}
      <Animated.View
        onLayout={(event) => {
          setBarHeight(event.nativeEvent.layout.height);
        }}
        style={turnOver?.turning.bar}
      >
        <PageBar
          look={look}
          testID="session"
          kind="close"
          label={t('practice.end')}
          onPress={close}
          title={titleOf(scope, areaName, language, t)}
          // The tally stands under the title from the first answer.
          line={
            session.answered === 0
              ? t('practice.questionCount', { count: session.size })
              : t('practice.tally', { right: session.correct, total: session.answered })
          }
          tools={
            <>
              <LanguageButton question={shown} onMissing={setNotice} />
              <ReadAloudButton
                key={`${question.id}-${shown.language}-${answer?.answer ?? ''}`}
                {...readAloudTexts(
                  question,
                  shown.language,
                  answer === undefined
                    ? undefined
                    : explanationOf(question, answer.answer, shown.language),
                )}
                onNotice={setNotice}
              />
            </>
          }
        />
        {fixed ? (
          <Parts
            number={session.number}
            size={session.size}
            look={look}
            line={scrolled}
            testID="session-parts"
          />
        ) : (
          <View style={[styles.line, scrolled && { backgroundColor: `${look.ink}33` }]} />
        )}
      </Animated.View>
      <QuestionStage
        suit={practiceSuit}
        pages={[following, asked, before].filter((one) => one !== undefined)}
        number={asked.number}
        waits={waits}
        onRest={() => {
          setBefore(undefined);
        }}
        turnOver={turnOver}
        areaOf={(id, shownIn) => ({
          thing: areaThing(id).small,
          name: areaName(id, shownIn).text,
        })}
        corner={({ id }) => (
          <SaveToggle
            on="picture"
            packageId={release.package}
            questionId={id}
            ink={look.ink}
            onChange={(saved) => {
              const text = saved ? t('practice.savedNote') : t('practice.unsavedNote');
              AccessibilityInfo.announceForAccessibility(text);
              showNote({ text, icon: saved ? BookmarkCheck : Bookmark });
            }}
          />
        )}
        notice={notice}
        width={width}
        under={answer === undefined ? 0 : Math.max(0, feedbackHeight - footerHeight)}
        onSelect={session.select}
        onOpenImage={() => {
          router.push({
            pathname: '/image',
            params: { package: question.package, question: question.id },
          });
        }}
        onScrolled={setScrolled}
      />
      {answer === undefined ? null : (
        <Reanimated.View
          key={`feedback-${question.id}-${String(session.answered)}`}
          exiting={goes}
          pointerEvents="box-none"
          style={StyleSheet.absoluteFill}
        >
          <AnswerPanel
            question={question}
            answer={answer}
            language={shown.language}
            provisions={release.provisions}
            look={look}
            part="practice"
            footerHeight={footerHeight}
            onHeight={setFeedbackHeight}
          />
        </Reanimated.View>
      )}
      <Animated.View
        onLayout={(event) => {
          setFooterHeight(event.nativeEvent.layout.height);
        }}
        style={turnOver?.turning.foot}
      >
        {answer === undefined ? (
          <Foot
            look={look}
            label={t('practice.answer')}
            disabled={session.selected === undefined}
            feel="none"
            onPress={submit}
            testID="answer"
          />
        ) : (
          <Foot
            look={look}
            on
            label={t(coming === undefined ? 'book.seeResult' : 'practice.next')}
            onPress={next}
            testID="next"
          />
        )}
      </Animated.View>
      <ShortNote note={note} top={barHeight} ground={look.ink} testID="saved-note" />
    </View>
  );
}

/**
 * The title of a session, which names what it practises, as on the other
 * pages (the PO, 2026-12-22): an area's name is content, in its own language.
 */
function titleOf(
  scope: PracticeScope,
  areaName: (testArea: string, language: Language) => ShownText,
  language: Language,
  t: TFunction,
): ShownText {
  switch (scope.kind) {
    case 'all':
      return { text: t('practice.page.mixed'), language };
    case 'mistakes':
      return { text: t('practice.mistakes'), language };
    case 'exam':
      return { text: t('practice.examMistakes'), language };
    case 'saved':
      return { text: t('practice.savedScope'), language };
    case 'step':
      return { text: t('plan.session.title'), language };
    case 'area':
      return areaName(scope.testArea, language);
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  ground: groundOf(look),
  line: { height: StyleSheet.hairlineWidth },
});
