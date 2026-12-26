// S44 The end of a round of traffic situations (D-213, D-218, SWR-APP-399), in
// the places of the other parts: how many the learner had right at the first
// try and how many they have solved now, what the round practised, with the
// way to the lesson of a missed one, and Din plan with the minutes of today.
// Klar goes back to where the round began, and the link starts the next one.
import {
  publishedMoments,
  studiedActivities,
  type Database,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import { Fragment, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { Access } from '../access/access';
import { useExplainLock } from '../access/LockProvider';
import type { Offer } from '../access/offer';
import { useAccess, useOffer } from '../access/useAccess';
import { BookBar, PartTag } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { lessonAbout, type LessonAbout } from '../book/lessonAbout';
import { StateCorner } from '../book/StateMarks';
import { useCountWord } from '../book/stateWords';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { rowArt, StillRow } from '../design/StillRow';
import { colours, meaningColours, pageMargin, partSizes, spacing } from '../design/tokens';
import { CardRow, Hairline, WhiteCard } from '../design/WhiteCard';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';
import { usePlanToday } from '../home/planNext';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { planOfToday } from '../plan/planFacts';
import { sessionOf } from '../plan/planView';
import { HeroCard, ProgressMeter } from '../practice/HeroCard';
import { useStore } from '../store/StoreProvider';

import { situationRoundEnd, type PractisedExercise } from './roundEnd';
import { readSituationFacts } from './situationFacts';
import { SituationPicture } from './SituationPicture';
import { stateSymbols } from './situationTally';

const look = partColours.sim;

/** How the page comes over the milk white that the scene leaves behind, in milliseconds. */
const comes = 240;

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
  const { direction } = useLanguage();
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
  const figure = t('practice.sessionEnd.figure', { right: end.right, total: end.met });
  const line =
    end.gained > 0 ? t('simulator.end.gained', { number: end.gained }) : t('simulator.end.solved');

  return (
    <View style={[styles.screen, { direction }]} testID="situations-end">
      <Animated.View entering={FadeIn.duration(comes)} style={styles.screen}>
        <BookBar kind="close" onPress={onDone} scrolled={false}>
          <PartTag label={t('home.parts.sim')} pill={look.pill} ink={look.ink} />
        </BookBar>
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: pageMargin * fit,
            paddingTop: 14 * fit,
            paddingBottom: spacing.l * fit,
          }}
        >
          <AppText accessibilityRole="header" style={styles.title}>
            {t('signs.end.title')}
          </AppText>
          <AppText
            style={[styles.subtitle, { marginTop: spacing.xs * fit }]}
            testID="situations-end-sub"
          >
            {t('simulator.end.subtitle', {
              situations: t('simulator.count', { count: end.met }),
              minutes: t('practice.sessionEnd.minutes', { count: minutes }),
            })}
          </AppText>
          <HeroCard
            label={t('signs.end.firstTry')}
            title={figure}
            art={<PartDrawing part="sim" size={56 * fit} />}
            meter={<ProgressMeter share={end.solved / end.total} testID="situations-end-solved" />}
            figure={t('practice.page.ofCount', { done: end.solved, total: end.total })}
            figureColour={end.solved === end.total ? meaningColours.good.ink : colours.text}
            line={line}
            spoken={`${t('signs.end.firstTry')}: ${figure}. ${t('simulator.page.solvedSpoken', { solved: end.solved, total: end.total })} ${line}`}
            look={look}
            testID="situations-end-card"
          />
          <WhiteCard title={t('simulator.end.practised')} testID="practised">
            {end.exercises.map((practised, index) => (
              <Fragment key={practised.exercise.id}>
                {index === 0 ? null : <Hairline />}
                <PractisedRow practised={practised} lesson={lessons.get(practised.situation.id)} />
              </Fragment>
            ))}
          </WhiteCard>
          {planToday === undefined ? null : (
            <WhiteCard>
              <CardRow
                ink={look.ink}
                art={
                  <View style={[styles.art, { borderRadius: 12 * fit }]}>
                    <PartDrawing part="plan" size={44 * fit} share={planToday.today?.share ?? 0} />
                  </View>
                }
                name={t('home.parts.plan')}
                line={planToday.line}
                onPress={onPlan}
                testID="situations-end-plan"
              />
            </WhiteCard>
          )}
        </ScrollView>
        <BookFooter
          label={t('practice.sessionEnd.done')}
          onPress={onDone}
          link={{
            label: more === undefined ? t('signs.end.again') : t('signs.end.more', { count: more }),
            onPress: onGoOn,
            testID: 'situations-go-on',
          }}
          testID="situations-done"
        />
      </Animated.View>
    </View>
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
  const { text: name } = textIn(exercise.name, language);
  const size = rowArt * fit;
  const art = (
    <View>
      <SituationPicture
        situation={situation}
        style={{ width: size, height: size, borderRadius: 12 * fit }}
      />
      <StateCorner symbol={stateSymbols[right ? 'solved' : 'missed']} size={20} out={5} />
    </View>
  );
  const testID = `practised-${exercise.id}`;
  if (right || lesson === undefined) {
    const line = !right
      ? t('simulator.end.comesBack')
      : met === 1
        ? t('simulator.end.firstTry')
        : met === 2
          ? t('simulator.end.bothTimes')
          : t('simulator.end.allTimes', { word: countWord(met) });
    return <StillRow art={art} name={name} line={line} testID={testID} />;
  }
  return (
    <CardRow
      ink={look.ink}
      art={art}
      name={name}
      line={t('simulator.end.lesson', {
        minutes: t('practice.sessionEnd.minutes', { count: lesson.minutes }),
      })}
      onPress={() => {
        const target = { pathname: '/book/lesson', params: { moment: lesson.moment } } as const;
        if (lesson.locked) explainLock({ what: 'moment', target });
        else router.push(target);
      }}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  subtitle: {
    color: colours.mutedText,
  },
  art: {
    overflow: 'hidden',
  },
});
