// S44 The end of a round of road signs (D-189, D-196, SWR-APP-283, WP-258): how
// many signs the learner had right at the first try, how many they know now,
// the signs of the round with the marks of their new states, the missed ones
// first, and Din plan with the minutes of today. A sign opens along the road
// with the others (SignViewer). Klar goes back to where the round began, and
// Öva 10 till starts the next one.
import { studiedActivities, type Database, type InstalledRelease } from '@teoriproffs/local-store';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { Offer } from '../access/offer';
import { useOffer } from '../access/useAccess';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { meaningColours, pageMargin, spacing } from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';
import { usePlanToday } from '../home/planNext';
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

import { endStates, roundEndOf, type RoundEnd } from './roundEnd';
import { readSignFacts } from './signFacts';
import { signAspect } from './SignPicture';
import { useSignTally } from './SignState';
import { SignViewer } from './SignViewer';
import { posterOf } from './stage/poster';
import { SignOnPoster } from './stage/SignOnPoster';
import { Tally } from './stage/Tally';
import { TryRing } from './stage/TryRing';

const look = partColours.signs;

/** The most room that the signs of the round take in height, in dp at a fit of 1. */
const signsHigh = 150;
/** In ms: how long the first signs take to come up, and how many of them do. */
const comes = { time: 900, most: 20 } as const;

interface EndOfRoundProps {
  release: InstalledRelease;
  roundId: string;
  /** How many signs the next round has, or undefined when it would only have the same signs again. */
  more: number | undefined;
  onDone: () => void;
  onGoOn: () => void;
  onPlan: () => void;
}

/** What the end reads from the device, once the round's study time is kept. */
function readEnd(db: Database, release: InstalledRelease, offer: Offer, roundId: string) {
  const facts = readSignFacts(db, release, offer);
  const studied = studiedActivities(db, release.package, '').find(
    (activity) => activity.activityId === roundId,
  );
  const plan = planOfToday(db, release, learnerAnswers.get(), new Date(), offer);
  return {
    facts,
    end: roundEndOf(facts, roundId),
    minutes: Math.max(1, Math.round(studied?.minutes ?? 0)),
    session: plan === undefined ? undefined : sessionOf(plan),
  };
}

export function EndOfRound({ release, roundId, more, onDone, onGoOn, onPlan }: EndOfRoundProps) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const db = useStore();
  const offer = useOffer();
  const fit = useFit();
  const [read, setRead] = useState(() => readEnd(db, release, offer, roundId));
  // The round's study time is kept as its activity ends, after this first
  // rendering, so the end reads its facts again as it shows.
  useFocusEffect(
    useCallback(() => {
      setRead(readEnd(db, release, offer, roundId));
    }, [db, release, offer, roundId]),
  );
  const [shown, setShown] = useState<string>();
  /** How far down on the page the learner has come. */
  const window = useWindowDimensions();
  const [seen, setSeen] = useState(window.height);
  const { facts, end, minutes, session } = read;
  const planToday = usePlanToday(session);
  const line = useEndLine()(end);
  const tally = useSignTally()(
    end.counts,
    endStates.filter((state) => end.counts[state] > 0),
  );
  const total = end.signs.length;
  const all = end.known === end.total;
  const known = t('signs.page.knownSpoken', { known: end.known, total: end.total });

  return (
    <View style={[styles.screen, { direction }]} testID="round-end">
      <PageBar
        look={look}
        testID="round-end"
        kind="close"
        onPress={onDone}
        title={{ text: t('signs.end.title'), language }}
        line={t('signs.end.subtitle', {
          signs: t('signs.count', { count: total }),
          minutes: t('practice.sessionEnd.minutes', { count: minutes }),
        })}
      />
      <ScrollView
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: 24 * fit,
        }}
        onScroll={({ nativeEvent: { contentOffset, layoutMeasurement } }) => {
          setSeen(Math.max(seen, contentOffset.y + layoutMeasurement.height));
        }}
        scrollEventThrottle={64}
      >
        <View
          accessible
          accessibilityLabel={`${t('signs.end.firstTry')}: ${t('practice.sessionEnd.figure', { right: end.right, total })}. ${line} ${known}`}
          style={styles.middle}
          testID="round-end-card"
        >
          <TryRing right={end.right} total={total} line={t('signs.stage.of', { total })} />
          <AppText style={[styles.quiet, { marginTop: 10 * fit }]}>
            {t('signs.stage.firstTry')}
          </AppText>
          <AppText style={[styles.gained, { marginTop: 12 * fit }]}>{line}</AppText>
          <AppText style={[styles.quiet, all && styles.whole]} testID="round-end-known">
            {known}
          </AppText>
        </View>
        <View style={{ height: 18 * fit }} />
        <Tally counts={tally} testID="round-end-tally" />
        <EndSigns end={end} seen={seen} onOpen={setShown} />
        {planToday === undefined ? null : (
          <View style={{ marginTop: 22 * fit }}>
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
              testID="round-end-plan"
            />
          </View>
        )}
      </ScrollView>
      <Foot
        look={look}
        label={t('practice.sessionEnd.done')}
        onPress={onDone}
        testID="round-done"
        quiet={{
          label: more === undefined ? t('signs.end.again') : t('signs.end.more', { count: more }),
          onPress: onGoOn,
          testID: 'round-go-on',
        }}
      />
      <SignViewer
        signs={end.signs.map(({ sign }) => sign)}
        shown={shown}
        title={{ text: t('signs.end.signs'), language }}
        line={t('signs.count', { count: total })}
        facts={facts}
        provisions={release.provisions}
        onClose={() => {
          setShown(undefined);
        }}
      />
    </View>
  );
}

/** The line of the card: how many more signs the learner knows, or else how the round moved them on. */
function useEndLine(): (end: RoundEnd) => string {
  const { t } = useTranslation();
  return ({ gained, started, counts }) => {
    if (gained > 0) return t('signs.end.gained', { count: gained });
    if (started > 0) return t('signs.end.started', { count: started });
    return t(counts.missed > 0 ? 'signs.end.comeBack' : 'signs.end.kept');
  };
}

/** How far under what the learner sees the signs of a long round are drawn, in dp. */
const ahead = 600;

/** The signs of the round as on a poster, each with the mark of its new state, one after another. */
function EndSigns({
  end,
  seen,
  onOpen,
}: {
  end: RoundEnd;
  /** How far down on the page the learner has come, in dp. */
  seen: number;
  onOpen: (signId: string) => void;
}) {
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { shown } = useRising(true, comes.time);
  const { places, height } = posterOf(
    end.signs.map(({ sign }) => signAspect(sign)),
    { width: width - 2 * pageMargin * fit, height: signsHigh * fit },
    fit,
  );
  const together = Math.min(end.signs.length, comes.most);
  return (
    <View style={[styles.poster, { height, marginTop: spacing.s * fit }]} testID="round-end-signs">
      {end.signs.map(({ sign, state }, index) => {
        const place = places[index];
        if (place === undefined || place.y > seen + ahead) return null;
        const drawn = (
          <SignOnPoster
            key={sign.id}
            sign={sign}
            state={state}
            place={place}
            onPress={() => {
              onOpen(sign.id);
            }}
            testID={`round-end-sign-${sign.id}`}
          />
        );
        return index < together ? (
          <Animated.View
            key={sign.id}
            pointerEvents="box-none"
            style={[StyleSheet.absoluteFill, comesUp(shown, index, together)]}
          >
            {drawn}
          </Animated.View>
        ) : (
          drawn
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, ...groundOf(look) },
  middle: { alignItems: 'center' },
  quiet: { color: look.ink, fontSize: 14.5, lineHeight: 20, textAlign: 'center' },
  gained: {
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '600',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  whole: { color: meaningColours.good.ink, fontWeight: '600' },
  // The signs stand in the same order in every language.
  poster: { direction: 'ltr' },
  art: { overflow: 'hidden' },
});
