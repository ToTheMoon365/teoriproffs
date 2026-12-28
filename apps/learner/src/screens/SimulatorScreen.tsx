// S34 Simulator (D-211, D-218, D-224): the page of the traffic simulator,
// behind its door on Home. A road goes down the page, from place to place
// (SWR-APP-389) and through the small world of each exercise (SWR-APP-474). The
// learner's car stands before the exercise of the situation that Börja begins
// with, which has a card of its own (SWR-APP-403). The free version has the
// first situation of each place, with the way to the others (SWR-APP-401).
import type { Database, InstalledRelease } from '@teoriproffs/local-store';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedRef, useSharedValue } from 'react-native-reanimated';

import { AccessGate } from '../access/AccessGate';
import { useExplainLock } from '../access/LockProvider';
import type { Offer } from '../access/offer';
import { UnlockRow } from '../access/UnlockRow';
import { useOffer } from '../access/useAccess';
import { BookFooter } from '../book/BookFooter';
import { PartBar } from '../book/PartBar';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { colours, pageMargin, partSizes, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { filmParams, roundParams, type RoundScope } from '../simulator/roundScope';
import { nextSituationOf, readSituationFacts, withFilm } from '../simulator/situationFacts';
import { WorldsRoad } from '../simulator/WorldsRoad';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

/** The widest that the road is, in dp, so that it stays a road on a tablet. */
const widest = 480;

export function SimulatorScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  // The page reads what it shows again after a sync, which may bring another account's answers.
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <AccessGate what="situations" freeTier target={{ pathname: '/simulator' }}>
      <Fit>
        <Simulator key={revision} release={release} />
      </Fit>
    </AccessGate>
  );
}

/** What S34 reads from the device, again each time it comes into view. */
function readPage(db: Database, release: InstalledRelease, offer: Offer) {
  const facts = readSituationFacts(db, release, offer);
  return { facts, next: nextSituationOf(facts, Date.now()) };
}

function Simulator({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const fit = useFit();
  // A round changes what the learner has solved, so the page is read again each
  // time it comes into view, in state and effects, because the React Compiler
  // may reuse a value computed while rendering.
  const [page, setPage] = useState(() => readPage(db, release, offer));
  useFocusEffect(
    useCallback(() => {
      setPage(readPage(db, release, offer));
    }, [db, release, offer]),
  );
  const [scrolled, setScrolled] = useState(false);
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const high = useSharedValue(0);
  const touched = useSharedValue(false);
  const { facts, next } = page;

  // Without any situation on the device, the page of a part that is still to come shows (SWR-APP-378).
  if (next === undefined) return <Redirect href={{ pathname: '/soon', params: { part: 'sim' } }} />;
  const locked = next.kind === 'locked';
  const { all, open } = facts;

  function explain() {
    explainLock({ what: 'situations', target: { pathname: '/simulator' } });
  }

  /** Opens a round, which begins with the film of the exercise when it has one (SWR-APP-536). */
  function practise(scope: RoundScope, film: boolean) {
    const params = film ? filmParams(scope) : roundParams(scope);
    router.push({ pathname: '/simulator/practice', params });
  }

  function start() {
    if (next === undefined || locked) explain();
    else practise({ kind: 'all' }, withFilm([next.situation]) !== undefined);
  }

  return (
    <View style={[styles.screen, { direction }]} testID="simulator">
      <PartBar
        part="sim"
        scrolled={scrolled}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />
      <Animated.ScrollView
        ref={scroll}
        contentContainerStyle={[
          styles.page,
          { maxWidth: widest * fit, paddingTop: 14 * fit, paddingBottom: spacing.xl * fit },
        ]}
        onLayout={(event) => {
          high.set(event.nativeEvent.layout.height);
        }}
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        onScrollBeginDrag={() => {
          touched.set(true);
        }}
        scrollEventThrottle={32}
        testID="simulator-page"
      >
        <View style={{ paddingHorizontal: pageMargin * fit }}>
          <AppText accessibilityRole="header" style={styles.title}>
            {t('simulator.page.title')}
          </AppText>
          <AppText style={[styles.subtitle, { marginTop: spacing.xs * fit }]}>
            {t('simulator.page.subtitle')}
          </AppText>
          {open.length === all.length || locked ? null : (
            <UnlockRow
              title={t('simulator.unlockAll', { number: all.length })}
              line={t('simulator.freeToTry', { count: open.length })}
              look={partColours.sim}
              onPress={explain}
              testID="simulator-unlock"
            />
          )}
        </View>
        <WorldsRoad
          // The road is laid anew when the page turns to the other direction.
          key={direction}
          facts={facts}
          next={next}
          page={scroll}
          high={high}
          touched={touched}
          onStart={start}
          onPlace={({ place }) => {
            router.push({ pathname: '/simulator/place', params: { id: place.id } });
          }}
          onExercise={({ exercise, open: free, film }) => {
            if (free) practise({ kind: 'exercise', exercise: exercise.id }, film);
            else explain();
          }}
          onFilm={({ exercise }) => {
            practise({ kind: 'exercise', exercise: exercise.id }, true);
          }}
        />
      </Animated.ScrollView>
      <BookFooter
        label={t(locked ? 'lock.open' : 'home.start')}
        onPress={start}
        testID="simulator-start"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  page: {
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  subtitle: {
    color: colours.mutedText,
  },
});
