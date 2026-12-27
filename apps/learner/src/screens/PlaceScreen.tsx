// S53 A place of the simulator, such as crossings (D-218, SWR-APP-391): what
// one meets there, how many of its situations the learner has solved, how many
// died at such places in one year (SWR-APP-530), and its exercises as pictures,
// each with where the learner is with it. A picture starts a round of its
// exercise, and the button one of the whole place, as in a group of Vägmärken
// (S46). An exercise that comes with Hela vägen says so in the free version
// (SWR-APP-262, SWR-APP-401).
import type { Database, InstalledRelease } from '@teoriproffs/local-store';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { useExplainLock } from '../access/LockProvider';
import type { Offer } from '../access/offer';
import { useOffer } from '../access/useAccess';
import { BookFooter } from '../book/BookFooter';
import { PartBar } from '../book/PartBar';
import { spokenTally, StateBar, StateTally } from '../book/StateMarks';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { colours, pageMargin, partSizes, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { inSentence, textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { sentenceRows } from '../i18n/sentences';
import { HeroCard } from '../practice/HeroCard';
import { useStudyPackage } from '../practice/useStudyPackage';
import { ExerciseTiles } from '../simulator/ExerciseTiles';
import { InReality } from '../simulator/InReality';
import { filmParams, roundParams } from '../simulator/roundScope';
import { readSituationFacts, type PlaceGroup } from '../simulator/situationFacts';
import { SituationPicture } from '../simulator/SituationPicture';
import { useSituationTally } from '../simulator/situationTally';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

export function PlaceScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const release = useStudyPackage();
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <AccessGate
      what="situations"
      freeTier
      target={{ pathname: '/simulator/place', params: { id } }}
    >
      <Fit>
        <Place key={`${id}-${String(revision)}`} release={release} id={id} />
      </Fit>
    </AccessGate>
  );
}

/** What S53 reads from the device, again each time it comes into view. */
function readPlace(db: Database, release: InstalledRelease, offer: Offer, id: string) {
  const { places } = readSituationFacts(db, release, offer);
  return { places, group: places.find(({ place }) => place.id === id) };
}

function Place({ release, id }: { release: InstalledRelease; id: string }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const fit = useFit();
  const [{ places, group }, setFacts] = useState(() => readPlace(db, release, offer, id));
  useFocusEffect(
    useCallback(() => {
      setFacts(readPlace(db, release, offer, id));
    }, [db, release, offer, id]),
  );
  const [scrolled, setScrolled] = useState(false);
  if (group === undefined) return <MessageScreen message={t('simulator.none')} />;
  const { place, exercises } = group;
  const name = textIn(place.name, language);
  const about = place.about === undefined ? undefined : textIn(place.about, language);

  function practisePlace() {
    const params = roundParams({ kind: 'place', place: id });
    router.push({ pathname: '/simulator/practice', params });
  }

  return (
    <View style={[styles.screen, { direction }]} testID="place">
      <PartBar
        part="sim"
        scrolled={scrolled}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/simulator');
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
        <ContentText language={name.language} accessibilityRole="header" style={styles.title}>
          {name.text}
        </ContentText>
        {about === undefined ? null : (
          <ContentText
            language={about.language}
            style={[styles.about, { marginTop: spacing.xs * fit }]}
          >
            {sentenceRows(about.text)}
          </ContentText>
        )}
        <PlaceCard group={group} />
        <InReality
          statistics={release.definition.accidents}
          place={place}
          places={places}
          onPractise={practisePlace}
        />
        <ExerciseTiles
          exercises={exercises}
          onOpen={({ exercise, film }) => {
            // An exercise begins with its film when it has one (SWR-APP-536).
            const scope = { kind: 'exercise', exercise: exercise.id } as const;
            const params = film ? filmParams(scope) : roundParams(scope);
            router.push({ pathname: '/simulator/practice', params });
          }}
          onLocked={({ exercise }) => {
            explainLock({
              what: 'situations',
              target: { pathname: '/simulator/practice', params: { exercise: exercise.id } },
            });
          }}
        />
      </ScrollView>
      <BookFooter
        label={t('simulator.place.start', { place: inSentence(name) })}
        onPress={practisePlace}
        testID="place-start"
      />
    </View>
  );
}

/** How many situations of the place the learner has solved: a part of the bar for each state, and its number. */
function PlaceCard({ group: { situations, face, counts } }: { group: PlaceGroup }) {
  const { t } = useTranslation();
  const tally = useSituationTally()(counts);
  const figure = t('simulator.place.figure', {
    solved: counts.solved,
    count: situations.length,
  });
  return (
    <HeroCard
      label={t('simulator.place.solved')}
      title={figure}
      art={<SituationPicture situation={face} style={styles.art} />}
      meter={<StateBar counts={tally} testID="place-bar" />}
      meterHeight={14}
      figure=""
      foot={<StateTally counts={tally} spread over={12} testID="place-tally" />}
      spoken={`${t('simulator.place.solved')} ${figure}. ${spokenTally(tally)}`}
      look={partColours.sim}
      testID="place-card"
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
  about: {
    color: colours.mutedText,
  },
  // Its world is a little larger than the tile that it stands in.
  art: {
    width: '116%',
    marginTop: 3,
    marginStart: '-8%',
  },
});
