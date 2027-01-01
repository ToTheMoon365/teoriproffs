// S44 The end of a practice session (D-175, WP-258): what the session gave, and
// where its mistakes and minutes went. A ring says the right answers and shows
// each answer in the order it came as right or wrong (SWR-APP-217); from the
// 20th answer before the session, a row shows the expected share before and
// after it (SWR-APP-218); and rows lead to Dina fel and Din plan
// (SWR-APP-219). A session of mistakes that leaves none says so
// (SWR-APP-220), and one that used up the free questions says so in a popup
// over the end (SWR-APP-264).
import { estimateLikelyScore, examShortfalls } from '@teoriproffs/core';
import {
  answerEvents,
  publishedQuestions,
  studiedActivities,
  submittedExamIds,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Image, ScrollView, StyleSheet, View } from 'react-native';

import { useOffer } from '../access/useAccess';
import { useCountWord } from '../book/stateWords';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { pageMargin } from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';
import { usePlanToday } from '../home/planNext';
import { areaNameIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { Foot } from '../part/Foot';
import { groundOf } from '../part/ground';
import { PageBar } from '../part/PageBar';
import { comesUp, useRising } from '../part/rising';
import { SoftRow } from '../part/SoftRow';
import { planOfToday } from '../plan/planFacts';
import { sessionOf } from '../plan/planView';
import { useStore } from '../store/StoreProvider';

import { openQuestionsOf, practiceQuestionsOf } from './offeredQuestions';
import type { PracticeScope } from './session';
import { eventsBefore, sessionEndOf } from './sessionEnd';
import { AnswersRing } from './stage/AnswersRing';
import { GainRow } from './stage/GainRow';
import { areaThing, wayThings } from './things';

const look = partColours.practice;

interface EndOfSessionProps {
  release: InstalledRelease;
  scope: PracticeScope;
  sessionId: string;
  /** The questions of the session, as it chose them at its start. */
  questions: readonly string[];
  onDone: () => void;
  onGoOn: () => void;
  onMistakes: () => void;
  onPlan: () => void;
  /** Called once when the session gave the last of the free questions its first answer (SWR-APP-264). */
  onUsedUp: () => void;
}

/** In ms: the end comes up softly, first its ring and then the rows. */
const comes = 640;
/** How long the result stands alone before the popup says that the free questions are used up, in ms. */
const usedUpPause = 900;

/** What the end reads from the device, once the session's study time is kept. */
function readEnd(
  db: ReturnType<typeof useStore>,
  release: InstalledRelease,
  offer: ReturnType<typeof useOffer>,
  { scope, sessionId, questions }: Pick<EndOfSessionProps, 'scope' | 'sessionId' | 'questions'>,
) {
  const packageId = release.package;
  const format = release.definition.examFormat;
  const published = publishedQuestions(db, packageId);
  const events = answerEvents(db, packageId);
  const end = sessionEndOf({
    scope,
    sessionId,
    questions,
    events,
    offered: practiceQuestionsOf(db, packageId, offer).map((question) => question.id),
    open: openQuestionsOf(db, packageId, offer).map((question) => question.id),
    published: published.map((question) => question.id),
    free: offer === 'free tier',
  });
  const studied = studiedActivities(db, packageId, '').find(
    (activity) => activity.activityId === sessionId,
  );
  let gain: { before: number; after: number } | undefined;
  if (end.showsGain && examShortfalls(published, format).length === 0) {
    const request = {
      questions: published,
      events,
      examSessionIds: submittedExamIds(db, packageId),
      format,
      now: Date.now(),
    };
    const shareOf = (estimate: ReturnType<typeof estimateLikelyScore>) =>
      end.gainArea === undefined
        ? estimate.expected / format.scored
        : (estimate.areas.find((area) => area.testArea === end.gainArea)?.expectedShare ?? 0);
    gain = {
      before: shareOf(estimateLikelyScore({ ...request, events: eventsBefore(events, sessionId) })),
      after: shareOf(estimateLikelyScore(request)),
    };
  }
  const plan = planOfToday(db, release, learnerAnswers.get(), new Date(), offer);
  return {
    end,
    minutes: Math.max(1, Math.round(studied?.minutes ?? 0)),
    gain,
    session: plan === undefined ? undefined : sessionOf(plan),
  };
}

export function EndOfSession(props: EndOfSessionProps) {
  const { release, onDone, onGoOn, onMistakes, onPlan, onUsedUp } = props;
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const db = useStore();
  const offer = useOffer();
  const fit = useFit();
  const countWord = useCountWord();
  const [facts, setFacts] = useState(() => readEnd(db, release, offer, props));
  // The session's study time is kept as its activity ends, after this first
  // rendering, so the end reads its facts again as it shows.
  const { scope, sessionId, questions } = props;
  useFocusEffect(
    useCallback(() => {
      setFacts(readEnd(db, release, offer, { scope, sessionId, questions }));
    }, [db, release, offer, scope, sessionId, questions]),
  );
  const planToday = usePlanToday(facts.session);
  const { end, minutes, gain } = facts;
  const usedUp = offer === 'free tier' && end.usedUp;
  const sayUsedUp = useEffectEvent(onUsedUp);
  useEffect(() => {
    if (!usedUp) return undefined;
    const timer = setTimeout(() => {
      sayUsedUp();
    }, usedUpPause);
    return () => {
      clearTimeout(timer);
    };
  }, [usedUp]);
  const format = release.definition.examFormat;
  const total = end.answers.length;
  const wrong = total - end.right;
  const line = end.noMistakesLeft
    ? t('practice.mistakesDone')
    : end.inMistakes === 1
      ? t('practice.sessionEnd.inMistakesOne')
      : end.inMistakes > 1
        ? t('practice.sessionEnd.inMistakesMany', { word: countWord(end.inMistakes) })
        : wrong > 0
          ? t('practice.sessionEnd.cameBack')
          : t('practice.sessionEnd.allRight');
  const count = t('practice.questionCount', { count: end.mistakes });
  const mistakesLine =
    end.mistakes === 0
      ? t('practice.stage.noMistakes')
      : end.added === 0
        ? count
        : t('practice.sessionEnd.mistakesRow', {
            questions: count,
            added: t('practice.sessionEnd.added', { count: end.added }),
          });
  const { shown } = useRising(true, comes, { fromStart: true });

  return (
    <View style={[styles.screen, { direction }]} testID="practice-end">
      <PageBar
        look={look}
        testID="practice-end"
        kind="close"
        onPress={onDone}
        title={{
          text: t(
            end.noMistakesLeft ? 'practice.sessionEnd.noneLeft' : 'practice.sessionEnd.title',
          ),
          language,
        }}
        line={t('practice.sessionEnd.ofStep', {
          questions: t('practice.questionCount', { count: total }),
          minutes: t('practice.sessionEnd.minutes', { count: minutes }),
        })}
      />
      <ScrollView
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 22 * fit,
          paddingBottom: 24 * fit,
        }}
      >
        <Animated.View
          accessible
          accessibilityLabel={t('practice.sessionEnd.spoken', { right: end.right, total, line })}
          style={[styles.middle, comesUp(shown, 0, 3)]}
          testID="practice-end-card"
        >
          <AnswersRing
            look={look}
            answers={end.answers}
            right={end.right}
            line={t('practice.stage.ofRight', { total })}
            testID="practice-end-right"
          />
          <AppText style={[styles.line, { marginTop: 18 * fit }]} testID="practice-end-said">
            {line}
          </AppText>
        </Animated.View>
        <Animated.View style={[{ marginTop: 26 * fit, gap: 10 * fit }, comesUp(shown, 1, 3)]}>
          {gain === undefined ? null : (
            <GainRow
              name={
                end.gainArea === undefined
                  ? { text: t('practice.sessionEnd.allAreas'), language }
                  : areaNameIn(release.definition.testAreas, end.gainArea, language)
              }
              thing={end.gainArea === undefined ? undefined : areaThing(end.gainArea).small}
              before={gain.before}
              after={gain.after}
              pass={format.passMark / format.scored}
            />
          )}
          <SoftRow
            look={look}
            art={
              <Image
                source={wayThings.mistakes.small}
                fadeDuration={0}
                style={{ width: 42 * fit, height: 42 * fit }}
              />
            }
            title={t('practice.mistakes')}
            line={mistakesLine}
            onPress={end.mistakes === 0 ? undefined : onMistakes}
            testID="practice-end-mistakes"
          />
          {planToday === undefined ? null : (
            <SoftRow
              look={look}
              art={
                <View style={[styles.art, { borderRadius: 12 * fit }]}>
                  <PartDrawing part="plan" size={42 * fit} share={planToday.today?.share ?? 0} />
                </View>
              }
              title={t('home.parts.plan')}
              line={planToday.line}
              onPress={onPlan}
              testID="practice-end-plan"
            />
          )}
        </Animated.View>
      </ScrollView>
      <Foot
        look={look}
        label={t('practice.sessionEnd.done')}
        onPress={onDone}
        testID="practice-done"
        quiet={{ label: t('practice.sessionEnd.goOn'), onPress: onGoOn, testID: 'practice-go-on' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, ...groundOf(look) },
  middle: { alignItems: 'center' },
  line: {
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '600',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  art: { overflow: 'hidden' },
});
