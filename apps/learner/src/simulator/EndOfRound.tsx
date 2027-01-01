// S44 The end of a round of traffic situations (D-213, D-218, SWR-APP-399,
// WP-258), as the ends of the other parts: a ring says how many the learner
// had right at the first try, and under it stands how many they have solved
// now. Then comes what the round practised, each exercise with its world. One
// that the learner missed leads to the lesson with its rule. Din plan has the
// minutes of today. Klar goes back to where the round began, and the quiet way
// under it starts the next one.
import {
  publishedMoments,
  studiedActivities,
  type Database,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';
import Reanimated, { FadeIn } from 'react-native-reanimated';

import type { Access } from '../access/access';
import { useExplainLock } from '../access/LockProvider';
import type { Offer } from '../access/offer';
import { useAccess, useOffer } from '../access/useAccess';
import { lessonAbout, type LessonAbout } from '../book/lessonAbout';
import { StateCorner } from '../book/StateMarks';
import { useCountWord } from '../book/stateWords';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { meaningColours, pageMargin } from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';
import { usePlanToday } from '../home/planNext';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { Foot } from '../part/Foot';
import { groundOf } from '../part/ground';
import { PageBar } from '../part/PageBar';
import { comesUp, useRising } from '../part/rising';
import { SoftRow } from '../part/SoftRow';
import { planOfToday } from '../plan/planFacts';
import { sessionOf } from '../plan/planView';
import { AnswersRing } from '../practice/stage/AnswersRing';
import { useStore } from '../store/StoreProvider';

import { situationRoundEnd, type PractisedExercise } from './roundEnd';
import { readSituationFacts } from './situationFacts';
import { SituationPicture } from './SituationPicture';
import { stateSymbols } from './situationTally';

const look = partColours.sim;

/** In ms: how the page comes over the last scene, and then up, first its ring and then the rows. */
const endComes = 280;
const comes = 640;
/** How wide the world of an exercise and the drawing of Din plan are in their rows, in dp at a fit of 1. */
const art = { world: 60, plan: 42 } as const;

interface EndOfRoundProps {
  release: InstalledRelease;
  roundId: string;
  /** How many situations the next round has, or undefined when it would only have the same ones again. */
  more: number | undefined;
  onDone: () => void;
  onGoOn: () => void;
  onPlan: () => void;
}

/** What the end reads from the device, once the round's study time is kept. */
function readEnd(
  db: Database,
  release: InstalledRelease,
  offer: Offer,
  access: Access,
  roundId: string,
) {
  const facts = readSituationFacts(db, release, offer);
  const end = situationRoundEnd(facts, roundId);
  const moments = publishedMoments(db, release.package);
  const lessons = new Map<string, LessonAbout>();
  for (const { right, situation } of end.exercises) {
    if (right) continue;
    const about = moments
      .filter(({ knowledgePoints }) => knowledgePoints.includes(situation.knowledgePoint))
      .map(({ id }) => lessonAbout(db, release, access, id))
      .find((lesson) => lesson !== undefined);
    if (about !== undefined) lessons.set(situation.id, about);
  }
  const studied = studiedActivities(db, release.package, '').find(
    (activity) => activity.activityId === roundId,
  );
  const plan = planOfToday(db, release, learnerAnswers.get(), new Date(), offer);
  return {
    end,
    lessons,
    minutes: Math.max(1, Math.round(studied?.minutes ?? 0)),
    session: plan === undefined ? undefined : sessionOf(plan),
  };
}

export function EndOfRound({ release, roundId, more, onDone, onGoOn, onPlan }: EndOfRoundProps) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const db = useStore();
  const offer = useOffer();
  const access = useAccess();
  const fit = useFit();
  const [read, setRead] = useState(() => readEnd(db, release, offer, access, roundId));
  // The round's study time is kept as its activity ends, after this first
  // rendering, so the end reads its facts again as it shows.
  useFocusEffect(
    useCallback(() => {
      setRead(readEnd(db, release, offer, access, roundId));
    }, [db, release, offer, access, roundId]),
  );
  const { end, lessons, minutes, session } = read;
  const planToday = usePlanToday(session);
  const total = end.answers.length;
  const line =
    end.gained > 0
      ? t('simulator.end.gained', { count: end.gained })
      : t(end.right < total ? 'signs.end.comeBack' : 'simulator.end.kept');
  const figures = { solved: end.solved, total: end.total };
  const figure = t('practice.sessionEnd.figure', { right: end.right, total });
  const { shown } = useRising(true, comes, { fromStart: true });

  return (
    <Reanimated.View
      entering={FadeIn.duration(endComes)}
      style={[StyleSheet.absoluteFill, styles.screen, { direction }]}
      testID="situations-end"
    >
      <StatusBar style="dark" />
      <PageBar
        look={look}
        testID="situations-end"
        kind="close"
        onPress={onDone}
        title={{ text: t('signs.end.title'), language }}
        line={t('simulator.end.subtitle', {
          situations: t('simulator.count', { count: total }),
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
          accessibilityLabel={`${t('signs.end.firstTry')}: ${figure}. ${line} ${t('simulator.page.solvedSpoken', figures)}`}
          style={[styles.middle, comesUp(shown, 0, 3)]}
          testID="situations-end-card"
        >
          <AnswersRing
            look={look}
            answers={end.answers}
            right={end.right}
            line={t('signs.stage.of', { total })}
            testID="situations-end-right"
          />
          <AppText style={[styles.quiet, { marginTop: 10 * fit }]}>
            {t('signs.stage.firstTry')}
          </AppText>
          <AppText style={[styles.line, { marginTop: 12 * fit }]}>{line}</AppText>
          <AppText
            style={[styles.quiet, end.solved === end.total && styles.whole]}
            testID="situations-end-solved"
          >
            {t('simulator.stage.ofAll', figures)}
          </AppText>
        </Animated.View>
        <Animated.View style={[{ marginTop: 26 * fit, gap: 10 * fit }, comesUp(shown, 1, 3)]}>
          {end.exercises.map((practised) => (
            <PractisedRow
              key={practised.exercise.id}
              practised={practised}
              lesson={lessons.get(practised.situation.id)}
            />
          ))}
          {planToday === undefined ? null : (
            <SoftRow
              look={look}
              art={
                <View style={[styles.middle, { width: art.world * fit }]}>
                  <View style={[styles.plan, { borderRadius: 12 * fit }]}>
                    <PartDrawing
                      part="plan"
                      size={art.plan * fit}
                      share={planToday.today?.share ?? 0}
                    />
                  </View>
                </View>
              }
              title={t('home.parts.plan')}
              line={planToday.line}
              onPress={onPlan}
              testID="situations-end-plan"
            />
          )}
        </Animated.View>
      </ScrollView>
      <Foot
        look={look}
        label={t('practice.sessionEnd.done')}
        onPress={onDone}
        testID="situations-done"
        quiet={{
          label: more === undefined ? t('signs.end.again') : t('signs.end.more', { count: more }),
          onPress: onGoOn,
          testID: 'situations-go-on',
        }}
      />
    </Reanimated.View>
  );
}

/** An exercise of the round: how it went, or the lesson that says the rule when the learner missed it. */
function PractisedRow({
  practised: { exercise, situation, right, met },
  lesson,
}: {
  practised: PractisedExercise;
  lesson: LessonAbout | undefined;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const explainLock = useExplainLock();
  const countWord = useCountWord();
  const fit = useFit();
  const reads = right ? undefined : lesson;
  const line = right
    ? met === 1
      ? t('simulator.end.firstTry')
      : met === 2
        ? t('simulator.end.bothTimes')
        : t('simulator.end.allTimes', { word: countWord(met) })
    : reads === undefined
      ? t('simulator.end.comesBack')
      : t('simulator.end.lesson', {
          minutes: t('practice.sessionEnd.minutes', { count: reads.minutes }),
        });
  return (
    <SoftRow
      look={look}
      art={
        <View>
          <SituationPicture situation={situation} style={{ width: art.world * fit }} />
          <StateCorner symbol={stateSymbols[right ? 'solved' : 'missed']} size={20} out={2} />
        </View>
      }
      title={textIn(exercise.name, language)}
      line={line}
      onPress={
        reads === undefined
          ? undefined
          : () => {
              const target = {
                pathname: '/book/lesson',
                params: { moment: reads.moment },
              } as const;
              if (reads.locked) explainLock({ what: 'moment', target });
              else router.push(target);
            }
      }
      testID={`practised-${exercise.id}`}
    />
  );
}

const styles = StyleSheet.create({
  screen: groundOf(look),
  middle: { alignItems: 'center' },
  quiet: { color: look.ink, fontSize: 14.5, lineHeight: 20, textAlign: 'center' },
  line: {
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '600',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  whole: { color: meaningColours.good.ink, fontWeight: '600' },
  plan: { overflow: 'hidden' },
});
