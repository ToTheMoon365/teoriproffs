// S46 A group of road signs (D-189, D-196): how to know the group on the
// road, how the learner stands with its signs, the lesson about it, and its
// signs as on a poster, each with the symbol of what the learner knows of it
// (SWR-APP-280). A sign opens in its sheet (S47), and the button starts a
// round with the signs of the group. A group that comes with Hela vägen says so
// in the free version (SWR-APP-262).
import type { Database, InstalledRelease } from '@teoriproffs/local-store';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';

import type { Access } from '../access/access';
import { AccessGate } from '../access/AccessGate';
import { LockedPage } from '../access/LockedPage';
import { useExplainLock } from '../access/LockProvider';
import type { Offer } from '../access/offer';
import { useAccess, useOffer } from '../access/useAccess';
import { BookFooter } from '../book/BookFooter';
import { lessonAbout } from '../book/lessonAbout';
import { PartBar } from '../book/PartBar';
import { spokenTally, StateBar, StateTally } from '../book/StateMarks';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { colours, pageMargin, partSizes, spacing } from '../design/tokens';
import { CardRow, WhiteCard } from '../design/WhiteCard';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';
import { inSentence, textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { sentenceRows } from '../i18n/sentences';
import { HeroCard } from '../practice/HeroCard';
import { useStudyPackage } from '../practice/useStudyPackage';
import { canPractise, readSignFacts, type SignGroup } from '../signs/signFacts';
import { SignTile } from '../signs/SignPicture';
import { PosterRow, posterRows } from '../signs/SignPoster';
import { SignSheet } from '../signs/SignSheet';
import { useSignTally } from '../signs/SignState';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

const look = partColours.signs;

export function SignGroupScreen() {
  const { t } = useTranslation();
  const { id, sign } = useLocalSearchParams<{ id: string; sign?: string }>();
  const release = useStudyPackage();
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <AccessGate what="signs" freeTier target={{ pathname: '/signs/group', params: { id } }}>
      <Fit>
        <Group key={`${id}-${String(revision)}`} release={release} id={id} sign={sign} />
      </Fit>
    </AccessGate>
  );
}

/** What S46 reads from the device, again each time it comes into view. */
function readGroup(
  db: Database,
  release: InstalledRelease,
  offer: Offer,
  access: Access,
  id: string,
) {
  const facts = readSignFacts(db, release, offer);
  const group = facts.groups.find(({ category }) => category.id === id);
  return { facts, group, lesson: lessonAbout(db, release, access, group?.category.moment) };
}

function Group({
  release,
  id,
  sign,
}: {
  release: InstalledRelease;
  id: string;
  /** The sign whose sheet opens with the page, where another page leads to one. */
  sign: string | undefined;
}) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const access = useAccess();
  const explainLock = useExplainLock();
  const fit = useFit();
  const [page, setPage] = useState(() => readGroup(db, release, offer, access, id));
  useFocusEffect(
    useCallback(() => {
      setPage(readGroup(db, release, offer, access, id));
    }, [db, release, offer, access, id]),
  );
  const [scrolled, setScrolled] = useState(false);
  /** The sign in the sheet. */
  const [shown, setShown] = useState(sign);
  const { facts, group, lesson } = page;

  if (group === undefined) return <MessageScreen message={t('signs.none')} />;
  if (!group.open) {
    return <LockedPage what="signs" target={{ pathname: '/signs/group', params: { id } }} />;
  }
  const name = textIn(group.category.name, language);
  const about = textIn(group.category.about, language);

  return (
    <View style={[styles.screen, { direction }]} testID="sign-group">
      <PartBar
        part="signs"
        scrolled={scrolled}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/signs');
        }}
      />
      {/* The rows under the first ones are drawn as the learner scrolls. */}
      <FlatList
        data={posterRows(group.signs)}
        keyExtractor={(row) => row[0]?.id ?? ''}
        initialNumToRender={4}
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
        ListHeaderComponent={
          <>
            <ContentText language={name.language} accessibilityRole="header" style={styles.title}>
              {name.text}
            </ContentText>
            <ContentText
              language={about.language}
              style={[styles.about, { marginTop: spacing.xs * fit }]}
            >
              {sentenceRows(about.text)}
            </ContentText>
            <GroupCard group={group} />
            {lesson === undefined ? null : (
              <WhiteCard>
                <CardRow
                  ink={look.ink}
                  art={
                    <View style={[styles.art, { borderRadius: 12 * fit }]}>
                      <PartDrawing part="book" size={44 * fit} />
                    </View>
                  }
                  name={t('signs.group.lesson')}
                  line={`${t('home.parts.book')} · ${t('plan.session.minutes', { minutes: lesson.minutes })}`}
                  onPress={() => {
                    const target = {
                      pathname: '/book/lesson',
                      params: { moment: lesson.moment },
                    } as const;
                    if (lesson.locked) explainLock({ what: 'moment', target });
                    else router.push(target);
                  }}
                  testID="sign-group-lesson"
                />
              </WhiteCard>
            )}
            <View style={{ height: spacing.xs * fit }} />
          </>
        }
        renderItem={({ item }) => (
          <PosterRow signs={item} records={facts.records} onOpen={setShown} />
        )}
        testID="sign-poster"
      />
      {canPractise(facts.open) ? (
        <BookFooter
          label={t('signs.page.startGroup', { group: inSentence(name) })}
          onPress={() => {
            router.push({ pathname: '/signs/practice', params: { group: id } });
          }}
          testID="sign-group-start"
        />
      ) : null}
      <SignSheet
        signs={group.signs}
        shown={shown}
        onShow={setShown}
        onClose={() => {
          setShown(undefined);
        }}
        facts={facts}
        provisions={release.provisions}
      />
    </View>
  );
}

/** How the learner stands with the signs of the group: a part of the bar for each state, and its number. */
function GroupCard({ group }: { group: SignGroup }) {
  const { t } = useTranslation();
  const tally = useSignTally()(group.counts);
  const { counts, face, signs } = group;
  const figure = t('signs.group.figure', { known: counts.known, count: signs.length });
  return (
    <HeroCard
      label={t('signs.group.known')}
      title={figure}
      art={<SignTile sign={face} room={[42, 42]} height={56} ground={colours.surface} />}
      meter={<StateBar counts={tally} testID="sign-group-bar" />}
      meterHeight={14}
      figure=""
      foot={<StateTally counts={tally} spread over={12} testID="sign-tally" />}
      spoken={`${t('signs.group.known')} ${figure}. ${spokenTally(tally)}`}
      look={look}
      testID="sign-group-card"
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
  art: {
    overflow: 'hidden',
  },
});
