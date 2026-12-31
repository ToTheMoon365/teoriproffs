// The search of Vägmärken (D-189, D-196, SWR-APP-279, WP-258): a sign by its
// name, by its code such as C39, or by a word of its meaning, over the whole
// package and without a connection. Each hit has its picture, its code and its
// group, and how well the learner knows it, and opens along the road with the
// other hits (SignViewer). In the free version, a sign that comes with Hela
// vägen has the lock on its corner (SWR-APP-267).
import type { InstalledRelease, StoredRoadSign } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useCallback, useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccessGate } from '../access/AccessGate';
import { LockCorner } from '../access/LockCorner';
import { useExplainLock } from '../access/LockProvider';
import { useOffer } from '../access/useAccess';
import { BookBar } from '../book/BookBar';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { SearchField } from '../design/SearchField';
import { pageMargin, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { useFresh } from '../part/useFresh';
import { groundOf } from '../part/ground';
import { SoftRow } from '../part/SoftRow';
import { useStudyPackage } from '../practice/useStudyPackage';
import { findSigns, readSignFacts, type SignFacts } from '../signs/signFacts';
import { SignPicture } from '../signs/SignPicture';
import { SignStateSymbol, useSignStateWord } from '../signs/SignState';
import { SignViewer } from '../signs/SignViewer';
import { useStore } from '../store/StoreProvider';

const look = partColours.signs;

/** How many hits the page draws at first, and how many more as the learner scrolls towards the last of them. */
const drawn = 14;
/** How near the last drawn hit the page draws more, in dp. */
const nearEnd = 600;

export function SignSearchScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <AccessGate what="signs" freeTier target={{ pathname: '/signs' }}>
      <Fit>
        <SignSearch release={release} />
      </Fit>
    </AccessGate>
  );
}

function SignSearch({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const facts = useFresh(
    useCallback(() => readSignFacts(db, release, offer), [db, release, offer]),
  );
  const [text, setText] = useState('');
  // The hits follow the field when nothing else is going on, so that it never waits for them.
  const search = useDeferredValue(text);
  const [most, setMost] = useState(drawn);
  const [shown, setShown] = useState<string>();
  const hits = findSigns(facts.all, search, language);
  const open = new Set(facts.open.map(({ id }) => id));
  const mine = hits.filter(({ id }) => open.has(id));

  return (
    <View style={[styles.screen, { direction }]} testID="signs-search-page">
      <BookBar
        kind="back"
        clear
        scrolled={false}
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/signs');
        }}
      >
        <View style={styles.field}>
          <SearchField
            value={text}
            onChange={(next) => {
              setText(next);
              setMost(drawn);
            }}
            placeholder={t('signs.search.field')}
            clearLabel={t('coach.conversations.clear')}
            look={look}
            autoFocus
            testID="signs-search-field"
          />
        </View>
      </BookBar>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 10 * fit,
          paddingBottom: insets.bottom + spacing.l * fit,
          gap: 8 * fit,
        }}
        onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
          const left = contentSize.height - layoutMeasurement.height - contentOffset.y;
          if (left < nearEnd && most < hits.length) setMost(most + drawn);
        }}
        scrollEventThrottle={32}
      >
        <AppText
          accessibilityLiveRegion="polite"
          style={[styles.count, { marginBottom: 4 * fit }]}
          testID="signs-search-count"
        >
          {search.trim() === ''
            ? t('signs.search.hint')
            : hits.length === 0
              ? t('signs.search.none', { search: search.trim() })
              : t('signs.count', { count: hits.length })}
        </AppText>
        {hits.slice(0, most).map((sign) => (
          <Hit
            key={sign.id}
            sign={sign}
            facts={facts}
            open={open.has(sign.id)}
            onPress={() => {
              Keyboard.dismiss();
              if (open.has(sign.id)) setShown(sign.id);
              else explainLock({ what: 'signs', target: { pathname: '/signs' } });
            }}
          />
        ))}
      </ScrollView>
      <SignViewer
        signs={mine}
        shown={shown}
        title={{ text: `”${search.trim()}”`, language }}
        line={t('signs.count', { count: mine.length })}
        facts={facts}
        provisions={release.provisions}
        onClose={() => {
          setShown(undefined);
        }}
      />
    </View>
  );
}

interface HitProps {
  sign: StoredRoadSign;
  facts: SignFacts;
  /** Whether the learner may study the sign. */
  open: boolean;
  onPress: () => void;
}

/** A sign that matches the search, with its code, its group and how well the learner knows it. */
function Hit({ sign, facts, open, onPress }: HitProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const stateWord = useSignStateWord();
  const state = facts.records.get(sign.id)?.state ?? 'new';
  const name = textIn(sign.name, language);
  const category = facts.groups.find((group) => group.category.id === sign.category)?.category;
  const line = [sign.code, category === undefined ? '' : textIn(category.name, language).text]
    .filter((part) => part !== '')
    .join(' · ');
  const spoken = `${name.text}, ${line}`;
  return (
    <SoftRow
      look={look}
      art={
        <View style={[styles.art, { width: 52 * fit, height: 50 * fit }]}>
          <SignPicture sign={sign} room={[52, 48]} />
          {open ? null : <LockCorner size={48 * fit} look={look} />}
        </View>
      }
      title={name}
      line={line}
      // A sign without an answer has no mark.
      end={open && state !== 'new' ? <SignStateSymbol state={state} size={21} /> : null}
      spoken={
        !open
          ? t('access.lockedWholeWay', { name: spoken })
          : state === 'new'
            ? spoken
            : `${spoken}, ${stateWord(state)}`
      }
      onPress={onPress}
      testID={`signs-hit-${sign.id}`}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, ...groundOf(look) },
  field: { flex: 1 },
  count: { color: look.ink, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  art: { alignItems: 'center', justifyContent: 'center' },
});
