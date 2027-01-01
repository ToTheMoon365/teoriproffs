// The way to the test behind its card on Din plan (SWR-APP-165, SWR-APP-191,
// SWR-APP-192, D-166, WP-258): the phase that the learner is in, and the road
// with what is behind the car, the moment of now, the next ones, and the test.
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { useOffer } from '../access/useAccess';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { useExamStart } from '../exam/useExamStart';
import { planColours, type PartColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { ScrollPage } from '../part/ScrollPage';
import { SoftRow } from '../part/SoftRow';
import { useFresh } from '../part/useFresh';
import { flyingThings } from '../signpost/pictures';
import { useStore } from '../store/StoreProvider';

import { planOfToday, type PlanFacts } from './planFacts';
import { phaseOf, phases, roadOf, sessionOf, type RoadMoment, type RoadView } from './planView';
import { RoadCard } from './RoadCard';
import { useStartStep } from './startStep';
import { useStepText } from './stepText';
import { useAskStep } from './useAskStep';

/** The key of each phase's texts, in the order of the phases. */
const phaseKeys = ['start', 'moments', 'training', 'form', 'day'] as const;
/** The least fill of the phase of now, so that a phase just begun still shows where the learner is. */
const leastFill = 0.08;

export function WayPage({ release }: { release: InstalledRelease }) {
  const db = useStore();
  const offer = useOffer();
  const facts = useFresh(
    useCallback(
      () => planOfToday(db, release, learnerAnswers.get(), new Date(), offer),
      [db, release, offer],
    ),
  );
  const road = facts === undefined ? undefined : roadOf(facts);
  if (facts === undefined || road === undefined) return <NoWay />;
  return <Way release={release} facts={facts} road={road} />;
}

/** What stands there while the package has no plan. */
function NoWay() {
  const { t } = useTranslation();
  return (
    <ScrollPage
      look={planColours(0)}
      under="/plan"
      title={t('plan.road.title')}
      line=""
      testID="plan-way"
    >
      {(room) => (
        <View style={room}>
          <AppText variant="muted">{t('plan.empty')}</AppText>
        </View>
      )}
    </ScrollPage>
  );
}

function Way({
  release,
  facts,
  road,
}: {
  release: InstalledRelease;
  facts: PlanFacts;
  road: RoadView;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const look = planColours(facts.share);
  const start = useStartStep(release, facts.examInProgress, useExamStart(release));
  const { asks, popup } = useAskStep({ release, facts, onStart: start });
  const { index, share } = phaseOf(facts);
  const { testAreas, examFormat } = release.definition;
  const areaName = (id: string) => {
    const area = testAreas.find((candidate) => candidate.id === id);
    return area === undefined ? id : textIn(area.name, language).text;
  };
  const words = useStepText(facts, examFormat.questions);
  const now = sessionOf(facts).rows.find((row) => row.kind === 'planned' && row.first);
  /** What a popup says of a moment that comes after the step of now, which the learner may still choose (D-170). */
  const noteOf = ({ step }: RoadMoment) =>
    now?.kind !== 'planned' || (now.step.kind === 'moment' && now.step.moment === step.moment)
      ? undefined
      : t('plan.sheet.later', { now: words.planned(now.step, now.minutes).name });
  return (
    <ScrollPage
      look={look}
      under="/plan"
      title={t('plan.road.title')}
      line={t('plan.road.understood', { count: road.understood, total: road.total })}
      testID="plan-way"
    >
      {(room) => (
        <>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={room}>
            <Phase index={index} share={share} look={look} />
            <RoadCard
              road={road}
              facts={facts}
              green={look}
              examQuestions={examFormat.questions}
              areaName={areaName}
              onOpen={(moment) => {
                if (moment.locked) start(moment.step);
                else asks(moment, noteOf(moment));
              }}
            />
            <View style={{ marginTop: 14 * fit }}>
              <SoftRow
                look={look}
                art={
                  <Image
                    source={flyingThings.book}
                    fadeDuration={0}
                    resizeMode="contain"
                    style={{ width: 44 * fit, height: 44 * fit }}
                  />
                }
                title={t('plan.tiles.moments')}
                line={t('plan.tiles.momentsLine', {
                  moments: facts.moments.length,
                  count: new Set(facts.moments.map(({ testArea }) => testArea)).size,
                })}
                onPress={() => {
                  router.push('/book');
                }}
                testID="plan-page-moments"
              />
            </View>
          </ScrollView>
          {popup}
        </>
      )}
    </ScrollPage>
  );
}

/** The phase of the plan that the learner is in, out of five, and how far they have come in it (SWR-APP-191, SWR-APP-192). */
function Phase({ index, share, look }: { index: number; share: number; look: PartColours }) {
  const { t } = useTranslation();
  const fit = useFit();
  const key = phaseKeys[index] ?? 'start';
  return (
    <View
      accessible
      accessibilityLabel={`${t('plan.phase.count', { number: index + 1, total: phases.length })}, ${t(`plan.phases.${key}.name`)}. ${t(`plan.phases.${key}.what`)}`}
      testID="plan-phase"
    >
      <AppText style={[styles.count, { color: look.ink }]}>
        {t('plan.phase.count', { number: index + 1, total: phases.length })}
      </AppText>
      <AppText style={styles.name}>{t(`plan.phases.${key}.name`)}</AppText>
      <AppText style={[styles.what, { marginTop: 2 * fit }]}>
        {t(`plan.phases.${key}.what`).replace('\n', ' ')}
      </AppText>
      <View style={[styles.track, { gap: 6 * fit, marginTop: 14 * fit, marginBottom: 20 * fit }]}>
        {phases.map((phase, at) => (
          <View
            key={phase}
            style={[styles.piece, { height: 8 * fit, borderRadius: 4 * fit }]}
            testID={`plan-phase-${String(at)}`}
          >
            {at <= index ? (
              <View
                style={[
                  styles.fill,
                  {
                    width: `${String(at < index ? 100 : Math.max(leastFill, share) * 100)}%`,
                    borderRadius: 4 * fit,
                    backgroundColor: look.line,
                  },
                ]}
              />
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  count: { fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  name: {
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '600',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  what: { color: colours.mutedText, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  track: { flexDirection: 'row' },
  piece: { flex: 1, overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.85)' },
  fill: { position: 'absolute', top: 0, bottom: 0, start: 0 },
});
