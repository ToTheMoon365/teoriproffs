// S34 Simulator (D-211, D-218): the page of the traffic simulator, behind its
// door on Home, in the pattern of Vägmärken (S18). The card on top shows the
// situation that Börja begins with (SWR-APP-403). Under it stand the places,
// each with how many of its situations the learner has solved (SWR-APP-389).
// The free version has the first situation of each place, with the way to the
// others (SWR-APP-401).
import type { Database, InstalledRelease } from '@teoriproffs/local-store';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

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
import { NextSituationCard } from '../simulator/NextSituationCard';
import { PlaceRows } from '../simulator/PlaceRows';
import { nextSituationOf, readSituationFacts } from '../simulator/situationFacts';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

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
  const { facts, next } = page;

  // Without any situation on the device, the page of a part that is still to come shows (SWR-APP-378).
  if (next === undefined) return <Redirect href={{ pathname: '/soon', params: { part: 'sim' } }} />;
  const locked = next.kind === 'locked';
  const { all, open } = facts;

  function explain() {
    explainLock({ what: 'situations', target: { pathname: '/simulator' } });
  }

  function start() {
    if (locked) explain();
    else router.push('/simulator/practice');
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
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
      >
        <AppText accessibilityRole="header" style={styles.title}>
          {t('simulator.page.title')}
        </AppText>
        <AppText style={[styles.subtitle, { marginTop: spacing.xs * fit }]}>
          {t('simulator.page.subtitle')}
        </AppText>
        <NextSituationCard next={next} onPress={start} />
        {open.length === all.length || locked ? null : (
          <UnlockRow
            title={t('simulator.unlockAll', { number: all.length })}
            line={t('simulator.freeToTry', { count: open.length })}
            look={partColours.sim}
            onPress={explain}
            testID="simulator-unlock"
          />
        )}
        <PlaceRows
          facts={facts}
          onOpen={({ place }) => {
            router.push({ pathname: '/simulator/place', params: { id: place.id } });
          }}
        />
      </ScrollView>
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
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  subtitle: {
    color: colours.mutedText,
  },
});
